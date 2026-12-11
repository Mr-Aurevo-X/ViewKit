// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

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

/** Écarte guides, contenus sponsorisés, préventes et prédictions de prix. */
const GUIDE_PATTERN =
  /\b(how to buy|comment acheter|best crypto to buy|meilleures? cryptos? à acheter|sponsored|sponsorisé|partenaire|press release|communiqué de presse|presale|prévente|pre-sale|price predictions?|prédictions? (de|du) (prix|cours)|could (hit|reach|soar)|pourrait (atteindre|grimper|exploser)|to the moon|\d+x gains?|airdrop guide)/i;

export function titleTokens(value: string): string[] {
  return core.titleTokens(value);
}

export function isGuide(title: string, category: string): boolean {
  return core.isGuide(title, category, GUIDE_PATTERN);
}
