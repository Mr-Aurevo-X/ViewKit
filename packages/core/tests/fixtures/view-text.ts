// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Données propres à chaque View, copiées de leur `lib/text.ts` (10 décembre 2026)
 * pour vérifier que le cœur reproduit leur comportement. Elles restent dans les View.
 */

/** PluriView : mots vides néerlandais, allemands et luxembourgeois. */
export const PLURI_EXTRA_STOP_WORDS: ReadonlySet<string> = new Set([
  "het", "van", "een", "voor", "met", "niet", "zijn", "ook", "naar", "bij", "door", "over", "maar", "nog", "wil", "wordt",
  "der", "die", "das", "und", "mit", "von", "den", "dem", "ein", "eine", "nicht", "sich", "auf", "aus", "fur", "ist",
  "fir", "mat", "vun", "dat", "dei", "ass", "och", "eng", "ech",
]);

/** PluriView : institutions et lieux belges et européens. */
export const PLURI_ANCHOR_ALIASES: ReadonlyMap<string, string> = new Map(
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

/** PluriView et GamingView : guides de jeu. */
export const GAMING_GUIDE_PATTERN = /\b(astuce|soluce|walkthrough|où trouver|ou trouver|guide d['’]|bon plan|codes? de triche)\b/i;

/** CryptoView : guides d'achat, contenus sponsorisés, préventes, prédictions de prix. */
export const CRYPTO_GUIDE_PATTERN =
  /\b(how to buy|comment acheter|best crypto to buy|meilleures? cryptos? à acheter|sponsored|sponsorisé|partenaire|press release|communiqué de presse|presale|prévente|pre-sale|price predictions?|prédictions? (de|du) (prix|cours)|could (hit|reach|soar)|pourrait (atteindre|grimper|exploser)|to the moon|\d+x gains?|airdrop guide)/i;
