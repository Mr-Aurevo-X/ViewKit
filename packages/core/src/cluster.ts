// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Regroupement des articles des flux en sujets.
 * Version commune à PluriView, CryptoView et GamingView (voir docs/MIGRATION.md).
 * Ce qui est propre à une View passe par `ClusterOptions`.
 */

import { brandOf, fnv1a, isCommonAnchor, jaccard, productTokens, sharedCount, titleAnchors, titleTokens } from "./text.ts";
import type { StoryOf, StorySourceOf, WireItemOf } from "./types.ts";

/** Écart maximal entre un article et le premier article d'un sujet. */
export const CLUSTER_WINDOW_MS = 72 * 60 * 60 * 1000;

/** Nombre maximal d'articles dans un sujet. */
export const MAX_ITEMS_PER_STORY = 8;

/** Types de médias officiels par défaut : un recoupement avec l'un d'eux rend le sujet important. */
export const DEFAULT_OFFICIAL_KINDS: readonly string[] = ["officielle", "laboratoire"];

/** Article lu dans un flux : `WireItemOf` (types.ts), paramétré par rubrique, langue et type de média. */
export type ClusterItem<Desk extends string = string, Lang extends string = string, Kind extends string = string> = WireItemOf<Desk, Lang, Kind>;

/** Source d'un sujet : `StorySourceOf` (types.ts). */
export type ClusterSource<Lang extends string = string, Kind extends string = string> = StorySourceOf<Lang, Kind>;

/** Sujet regroupé : `StoryOf` (types.ts). `actors` est vide sans `matchActors`. */
export type ClusterStory<Desk extends string = string, Lang extends string = string, Kind extends string = string> = StoryOf<Desk, Lang, Kind>;

export interface ClusterOptions<Desk extends string = string> {
  /** Mots vides en plus de la base FR/EN (voir `titleTokens`). */
  extraStopWords?: ReadonlySet<string>;
  /** Table d'alias des institutions et lieux (voir `titleAnchors`). */
  anchorAliases?: ReadonlyMap<string, string>;
  /**
   * Fusionne deux articles de langues différentes qui partagent au moins deux ancres,
   * dont un nom propre hors de la table d'alias (PluriView : français et néerlandais).
   */
  crossLanguage?: boolean;
  /**
   * Identifiants des acteurs cités dans un texte (CryptoView, GamingView).
   * Remplit `story.actors`, et la fusion de repli demande alors le même produit, le même acteur et un mot commun,
   * au lieu du même produit et de deux mots communs.
   */
  matchActors?: (text: string) => readonly string[];
  /**
   * Rubriques et catégorie d'un article, recalculées par la View (CryptoView, GamingView).
   * Sans cette fonction : la rubrique du flux, et la catégorie de l'article principal.
   */
  classify?: (item: ClusterItem<Desk>) => { category: string; desks: readonly Desk[] };
  /** Rubriques placées en dernier dans `story.desks` (PluriView : `["world"]`). */
  trailingDesks?: readonly Desk[];
  /** Types de médias officiels. Par défaut : `DEFAULT_OFFICIAL_KINDS`. */
  officialKinds?: readonly string[];
}

type Bucket<Item> = {
  tokens: Set<string>;
  products: Set<string>;
  anchors: Set<string>;
  actors: Set<string>;
  language: string;
  publishedAt: number;
  items: Item[];
};

const NO_ALIASES: ReadonlyMap<string, string> = new Map();

/**
 * Nombre de sources indépendantes : le minimum entre médias distincts (par nom, sans casse)
 * et marques de domaine distinctes. Un média ne se recoupe pas avec lui-même par ses liens,
 * et euractiv.fr et euractiv.com comptent pour une seule source.
 */
export function independentSources(sources: readonly { outlet: string; url: string }[]): number {
  const outlets = new Set(sources.map((source) => source.outlet.trim().toLowerCase()));
  const brands = new Set(sources.map((source) => brandOf(source.url)));
  return Math.min(outlets.size, brands.size);
}

/** Entre deux langues, les mots diffèrent : il faut au moins deux ancres communes, dont un nom propre hors de la table d'alias. */
function sameAnchors(left: Set<string>, right: Set<string>, aliases: ReadonlyMap<string, string>): boolean {
  const shared = [...left].filter((anchor) => right.has(anchor));
  return shared.length >= 2 && shared.some((anchor) => !/^\d/.test(anchor) && !isCommonAnchor(anchor, aliases));
}

function time(iso: string): number {
  return Date.parse(iso);
}

/** Regroupe les articles en sujets, triés : importants d'abord, puis du plus récent au plus ancien. */
export function clusterItems<Desk extends string, Lang extends string, Kind extends string>(
  items: readonly ClusterItem<Desk, Lang, Kind>[],
  options: ClusterOptions<Desk> = {},
): ClusterStory<Desk, Lang, Kind>[] {
  type Item = ClusterItem<Desk, Lang, Kind>;
  const aliases = options.anchorAliases ?? NO_ALIASES;
  const matchActors = options.matchActors;
  const officialKinds = new Set(options.officialKinds ?? DEFAULT_OFFICIAL_KINDS);
  const trailing = new Set<string>(options.trailingDesks ?? []);

  const sameStory = (bucket: Bucket<Item>, next: Omit<Bucket<Item>, "items">): boolean => {
    if (Math.abs(bucket.publishedAt - next.publishedAt) > CLUSTER_WINDOW_MS) return false;
    if (options.crossLanguage && bucket.language !== next.language && sameAnchors(bucket.anchors, next.anchors, aliases)) return true;
    const overlap = sharedCount(bucket.tokens, next.tokens);
    const score = jaccard(bucket.tokens, next.tokens);
    const sameProduct = sharedCount(bucket.products, next.products) > 0;
    if (bucket.products.size > 0 && next.products.size > 0 && !sameProduct) return false;
    if (score >= 0.45 && overlap >= 2) return true;
    if (overlap >= 4) return true;
    if (matchActors) return sameProduct && sharedCount(bucket.actors, next.actors) > 0 && overlap >= 1;
    return sameProduct && overlap >= 2;
  };

  const buildStory = (group: Item[]): ClusterStory<Desk, Lang, Kind> => {
    const ordered = group.slice().sort((left, right) => {
      if (right.weight !== left.weight) return right.weight - left.weight;
      return time(right.publishedAt) - time(left.publishedAt);
    });
    const primary = ordered[0];
    if (!primary) throw new Error("cluster vide");
    const origin = group.slice().sort((left, right) => time(left.publishedAt) - time(right.publishedAt))[0] ?? primary;
    const summaryItem = ordered.find((item) => item.summary.length > 40) ?? primary;
    const sources: ClusterSource<Lang, Kind>[] = ordered.map((item) => ({
      outletId: item.outletId,
      outlet: item.outlet,
      url: item.url,
      title: item.title,
      language: item.language,
      kind: item.kind,
      publishedAt: item.publishedAt,
    }));

    let category: string;
    let seen: Desk[];
    if (options.classify) {
      const classify = options.classify;
      seen = [...new Set(group.flatMap((item) => [...classify(item).desks]))];
      category = classify(primary).category;
    } else {
      seen = [...new Set(ordered.map((item) => item.desk))];
      category = primary.category;
    }
    // Un sujet couvert par un bureau national reste dans ce bureau, même si un média international pèse plus.
    const desks = [...seen.filter((desk) => !trailing.has(desk)), ...seen.filter((desk) => trailing.has(desk))];

    const actors = matchActors ? [...new Set(group.flatMap((item) => [...matchActors(`${item.title}\n${item.summary}`)]))] : [];
    const independent = independentSources(sources);
    const official = sources.some((source) => officialKinds.has(source.kind));
    const cross = independent >= 2;
    const importance = independent >= 3 || (cross && official) ? "important" : "standard";
    // Date du sujet : la couverture la plus récente, pour qu'un sujet repris remonte.
    const times = group.map((item) => time(item.publishedAt)).filter((value) => !Number.isNaN(value));
    const publishedAt = times.length > 0 ? new Date(Math.max(...times)).toISOString() : primary.publishedAt;

    return {
      id: fnv1a(origin.url),
      title: primary.title,
      summary: summaryItem.summary,
      summaryOutlet: summaryItem.outlet,
      url: primary.url,
      desks,
      category,
      language: primary.language,
      importance,
      publishedAt,
      actors,
      sources,
      verification: cross ? "cross_checked" : "single_source",
    };
  };

  const unique = new Map<string, Item>();
  for (const item of items) {
    if (!unique.has(item.url)) unique.set(item.url, item);
  }
  const sorted = [...unique.values()].sort((left, right) => time(right.publishedAt) - time(left.publishedAt));
  const buckets: Bucket<Item>[] = [];
  for (const item of sorted) {
    const next = {
      tokens: new Set(titleTokens(item.title, options.extraStopWords)),
      products: new Set(productTokens(item.title)),
      anchors: options.crossLanguage ? titleAnchors(item.title, { aliases, extraStopWords: options.extraStopWords }) : new Set<string>(),
      actors: new Set(matchActors ? matchActors(item.title) : []),
      language: item.language,
      publishedAt: time(item.publishedAt),
    };
    const bucket = buckets.find((candidate) => candidate.items.length < MAX_ITEMS_PER_STORY && sameStory(candidate, next));
    if (bucket) {
      bucket.items.push(item);
      continue;
    }
    buckets.push({ ...next, items: [item] });
  }
  return buckets
    .map((bucket) => buildStory(bucket.items))
    .sort((left, right) => {
      if (left.importance !== right.importance) return left.importance === "important" ? -1 : 1;
      return time(right.publishedAt) - time(left.publishedAt);
    });
}
