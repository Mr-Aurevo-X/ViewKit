// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Filtre des articles selon les réglages du lecteur.
 * Version commune à PluriView, CryptoView et GamingView (voir docs/MIGRATION.md).
 */

import { withinDays } from "./format.ts";
import { FRONT_PAGE_DESK } from "./types.ts";

export { FRONT_PAGE_DESK };

/**
 * Champs d'un article utilisés par le filtre : un sous-ensemble de `Story` (types.ts).
 * Les tableaux sont en lecture seule et `actors` est facultatif, pour accepter aussi des formes réduites.
 */
export interface FilterableStory<Desk extends string = string, Lang extends string = string> {
  title: string;
  summary: string;
  publishedAt: string;
  desks: readonly Desk[];
  category: string;
  language: Lang;
  importance: "important" | "standard";
  verification: "single_source" | "cross_checked";
  sources: readonly { outlet: string }[];
  /** Identifiants des acteurs cités (CryptoView, GamingView). Absent chez PluriView. */
  actors?: readonly string[];
}

/** Réglages utilisés par le filtre : un sous-ensemble de `ReaderSettings` (types.ts). */
export interface FilterSettings<Desk extends string = string, Lang extends string = string> {
  desk: typeof FRONT_PAGE_DESK | Desk;
  category: string | null;
  /** Acteur choisi (CryptoView, GamingView). Absent ou null : pas de filtre. */
  actor?: string | null;
  query: string;
  days: number;
  essential: boolean;
  languages: readonly Lang[];
}

export interface FilterOptions {
  /** Instant de référence, en millisecondes. Par défaut : maintenant. */
  now?: number;
  /**
   * Nom d'un acteur à partir de son identifiant, pour la recherche.
   * Sans résolveur, ou s'il ne trouve rien, l'identifiant sert de nom.
   */
  actorName?: (id: string) => string | undefined;
}

export function storyMatches<Desk extends string, Lang extends string>(
  story: FilterableStory<Desk, Lang>,
  // NoInfer : les types viennent de l'article, pas des réglages (où `desk` peut valoir « une »).
  settings: FilterSettings<NoInfer<Desk>, NoInfer<Lang>>,
  options: FilterOptions = {},
): boolean {
  const now = options.now ?? Date.now();
  const actors = story.actors ?? [];
  if (!withinDays(story.publishedAt, settings.days, now)) return false;
  if (settings.desk !== FRONT_PAGE_DESK && !story.desks.includes(settings.desk)) return false;
  if (settings.category && story.category !== settings.category) return false;
  if (settings.actor && !actors.includes(settings.actor)) return false;
  if (!settings.languages.includes(story.language)) return false;
  if (settings.essential && story.importance !== "important" && story.verification !== "cross_checked") return false;
  const query = settings.query.trim().toLowerCase();
  if (!query) return true;
  const actorNames = actors.map((id) => options.actorName?.(id) ?? id).join(" ");
  const blob = `${story.title} ${story.summary} ${story.sources.map((source) => source.outlet).join(" ")} ${actorNames}`.toLowerCase();
  return query.split(/\s+/).every((part) => blob.includes(part));
}

/** Les rubriques et langues permises viennent du type des articles. */
export function selectStories<S extends FilterableStory<string, string>>(
  stories: readonly S[],
  settings: FilterSettings<S["desks"][number], S["language"]>,
  options: FilterOptions = {},
): S[] {
  return stories.filter((story) => storyMatches(story, settings, options));
}
