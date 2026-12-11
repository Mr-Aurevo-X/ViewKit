/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

// Le traitement du texte vient de @viewkit/core. Ce module n'ajoute que les données
// propres à l'app (voir ViewKit/docs/MIGRATION.md, « lib/text.ts »).

import * as core from "@viewkit/core";

export {
  brandOf,
  canonicalUrl,
  cleanText,
  clip,
  decodeEntities,
  domainOf,
  fnv1a,
  jaccard,
  normalizeTitle,
  productTokens,
  removeBlocks,
  safeHttpUrl,
  sharedCount,
  stripTags,
} from "@viewkit/core";

/** Mots vides néerlandais, allemands et luxembourgeois, en plus de la base FR/EN du cœur. */
const EXTRA_STOP_WORDS: ReadonlySet<string> = new Set([
  "het", "van", "een", "voor", "met", "niet", "zijn", "ook", "naar", "bij", "door", "over", "maar", "nog", "wil", "wordt",
  "der", "die", "das", "und", "mit", "von", "den", "dem", "ein", "eine", "nicht", "sich", "auf", "aus", "fur", "ist",
  "fir", "mat", "vun", "dat", "dei", "ass", "och", "eng", "ech",
]);

/**
 * Institutions et lieux qui changent de nom d'une langue à l'autre, ramenés à une forme commune.
 * Chaque forme commune est aussi sa propre clé, pour qu'elle compte au milieu d'un nom.
 */
const ANCHOR_ALIASES: ReadonlyMap<string, string> = new Map<string, string>(
  Object.entries({
    justice: "justice", justitie: "justice", justiz: "justice",
    bruxelles: "bruxelles", brussel: "bruxelles", brussels: "bruxelles",
    anvers: "anvers", antwerpen: "anvers",
    gand: "gand", gent: "gand",
    liege: "liege", luik: "liege",
    louvain: "louvain", leuven: "louvain",
    malines: "malines", mechelen: "malines",
    mons: "mons", bergen: "mons",
    courtrai: "courtrai", kortrijk: "courtrai",
    bruges: "bruges", brugge: "bruges",
    flandre: "flandre", vlaanderen: "flandre",
    wallonie: "wallonie", wallonia: "wallonie",
    belgique: "belgique", belgie: "belgique", belgien: "belgique", belgium: "belgique",
    europe: "europe", europa: "europe",
    allemagne: "allemagne", duitsland: "allemagne", deutschland: "allemagne", germany: "allemagne",
    france: "france", frankrijk: "france", frankreich: "france",
    luxembourg: "luxembourg", luxemburg: "luxembourg", letzebuerg: "luxembourg",
    chine: "chine", china: "chine",
    russie: "russie", rusland: "russie", russland: "russie", russia: "russie",
    ukraine: "ukraine", oekraine: "ukraine",
    israel: "israel",
    gaza: "gaza",
    otan: "otan", navo: "otan", nato: "otan",
    commission: "commission", commissie: "commission", kommission: "commission",
    parlement: "parlement", parliament: "parlement",
    chambre: "chambre", kamer: "chambre",
    senat: "senat", senaat: "senat",
    police: "police", politie: "police", polizei: "police",
  }),
);

/** Données de regroupement de PluriView, passées à clusterItems. */
export const CLUSTER_TEXT = { extraStopWords: EXTRA_STOP_WORDS, anchorAliases: ANCHOR_ALIASES } as const;

/** Écarte les guides de jeu (astuces, soluces, bons plans). */
const GUIDE_PATTERN = /\b(astuce|soluce|walkthrough|où trouver|ou trouver|guide d['’]|bon plan|codes? de triche)\b/i;

export function titleTokens(value: string): string[] {
  return core.titleTokens(value, EXTRA_STOP_WORDS);
}

/** Ancres d'un titre, identiques d'une langue à l'autre (noms propres, nombres). */
export function titleAnchors(title: string): Set<string> {
  return core.titleAnchors(title, { aliases: ANCHOR_ALIASES, extraStopWords: EXTRA_STOP_WORDS });
}

/** Vrai pour une institution ou un lieu de la table : utile en appoint, jamais suffisant seul. */
export function isCommonAnchor(anchor: string): boolean {
  return core.isCommonAnchor(anchor, ANCHOR_ALIASES);
}

export function isGuide(title: string, category: string): boolean {
  return core.isGuide(title, category, GUIDE_PATTERN);
}
