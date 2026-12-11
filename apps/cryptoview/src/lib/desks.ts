// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import type { DeskId } from "./types";

/** Bureaux du journal. Les analyses vivent dans l'onglet Pros. */
export const DESKS: { id: Exclude<DeskId, "analyses">; label: string; kicker: string; blurb: string }[] = [
  { id: "marches", label: "Marchés", kicker: "Marchés", blurb: "Cours, ETF, flux, entreprises du secteur." },
  { id: "bitcoin", label: "Bitcoin", kicker: "Bitcoin", blurb: "Réseau, minage, adoption, développement." },
  { id: "altcoins", label: "Ethereum & altcoins", kicker: "Altcoins", blurb: "Ethereum, Solana, DeFi, stablecoins." },
  { id: "regulation", label: "Régulation", kicker: "Règles", blurb: "SEC, ESMA, MiCA, justice." },
];

export const CATEGORIES: Record<string, { desk: DeskId; label: string }> = {
  marches: { desk: "marches", label: "Marchés" },
  industrie: { desk: "marches", label: "Industrie" },
  etf: { desk: "marches", label: "ETF" },
  securite: { desk: "marches", label: "Piratages" },
  bitcoin: { desk: "bitcoin", label: "Bitcoin" },
  minage: { desk: "bitcoin", label: "Minage" },
  technique: { desk: "bitcoin", label: "Technique" },
  ethereum: { desk: "altcoins", label: "Ethereum" },
  altcoins: { desk: "altcoins", label: "Altcoins" },
  defi: { desk: "altcoins", label: "DeFi" },
  stablecoins: { desk: "altcoins", label: "Stablecoins" },
  regulation: { desk: "regulation", label: "Régulation" },
  "etats-unis": { desk: "regulation", label: "États-Unis" },
  europe: { desk: "regulation", label: "Europe" },
  justice: { desk: "regulation", label: "Justice" },
  recherche: { desk: "analyses", label: "Recherche" },
  "on-chain": { desk: "analyses", label: "On-chain" },
  macro: { desk: "analyses", label: "Macro" },
  flux: { desk: "analyses", label: "Flux de fonds" },
};

export function categoriesFor(desk: DeskId): { id: string; label: string }[] {
  return Object.entries(CATEGORIES)
    .filter(([, category]) => category.desk === desk)
    .map(([id, category]) => ({ id, label: category.label }));
}

const RETAG: { desk?: DeskId; category: string; pattern: RegExp }[] = [
  { desk: "marches", category: "etf", pattern: /\b(etfs?|etps?|spot etf|blackrock|ibit|fidelity wise origin|grayscale)\b/i },
  { desk: "marches", category: "securite", pattern: /\b(hack(ed|ers?)?|exploit(ed)?|piratage|piraté|drained|rug ?pull|vol de)\b/i },
  { desk: "bitcoin", category: "minage", pattern: /\b(mining|miners?|minage|mineurs?|hashrate|hash rate|halving)\b/i },
  { desk: "bitcoin", category: "bitcoin", pattern: /\b(bitcoin|btc)\b/i },
  { desk: "altcoins", category: "stablecoins", pattern: /\b(stablecoins?|usdt|usdc|tether|circle|euroc)\b/i },
  { desk: "altcoins", category: "defi", pattern: /\b(defi|uniswap|aave|lido|maker|eigenlayer|restaking)\b/i },
  { desk: "altcoins", category: "ethereum", pattern: /\b(ethereum|ether|eth|vitalik)\b/i },
  { desk: "altcoins", category: "altcoins", pattern: /\b(solana|sol|xrp|ripple|cardano|ada|dogecoin|doge|avalanche|polkadot|tron|toncoin|chainlink|litecoin|memecoins?)\b/i },
  { desk: "regulation", category: "europe", pattern: /\b(mica|esma|amf|bce|ecb|euro numérique|digital euro|eba)\b/i },
  { desk: "regulation", category: "etats-unis", pattern: /\b(sec|cftc|congress|congrès|senate|sénat|genius act|clarity act|gensler|atkins)\b/i },
  { desk: "regulation", category: "justice", pattern: /\b(lawsuit|court|tribunal|procès|sentenced|condamné|indictment|inculp[ée]|plainte)\b/i },
];

/**
 * Ajoute les bureaux évoqués par le texte. La catégorie ne change que si la règle
 * appartient au bureau d'origine : un article de régulation qui cite Bitcoin reste en régulation.
 */
export function classify(desk: DeskId, category: string, text: string): { category: string; desks: DeskId[] } {
  const desks = new Set<DeskId>([desk]);
  let next = category;
  let settled = false;
  for (const rule of RETAG) {
    if (!rule.pattern.test(text)) continue;
    if (rule.desk && desk !== "analyses") desks.add(rule.desk);
    if (!settled && (!rule.desk || rule.desk === desk)) {
      next = rule.category;
      settled = true;
    }
  }
  return { category: next, desks: [...desks] };
}
