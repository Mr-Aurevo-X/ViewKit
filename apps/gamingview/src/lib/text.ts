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

/** Écarte les guides de jeu (astuces, soluces, bons plans). */
const GUIDE_PATTERN = /\b(astuce|soluce|walkthrough|où trouver|ou trouver|guide d['’]|bon plan|codes? de triche)\b/i;

export function titleTokens(value: string): string[] {
  return core.titleTokens(value);
}

export function isGuide(title: string, category: string): boolean {
  return core.isGuide(title, category, GUIDE_PATTERN);
}
