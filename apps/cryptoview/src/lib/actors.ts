// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import type { DeskId } from "./types";

export type Actor = {
  id: string;
  name: string;
  sector: string;
  blurb: string;
  site: string;
  desk: DeskId;
  pattern: RegExp;
  exact?: RegExp;
};

export const ACTORS: Actor[] = [
  { id: "binance", name: "Binance", sector: "Plateformes", blurb: "Premier exchange mondial en volume.", site: "https://www.binance.com", desk: "marches", pattern: /\b(binance|bnb chain|changpeng zhao|\bcz\b)\b/i },
  { id: "coinbase", name: "Coinbase", sector: "Plateformes", blurb: "Exchange coté au Nasdaq, réseau Base.", site: "https://www.coinbase.com", desk: "marches", pattern: /\b(coinbase|base network|base chain)\b/i },
  { id: "kraken", name: "Kraken", sector: "Plateformes", blurb: "Exchange américain.", site: "https://www.kraken.com", desk: "marches", pattern: /\bkraken\b/i },
  { id: "okx", name: "OKX", sector: "Plateformes", blurb: "Exchange et portefeuille.", site: "https://www.okx.com", desk: "marches", pattern: /\bokx\b/i },
  { id: "bybit", name: "Bybit", sector: "Plateformes", blurb: "Exchange de dérivés.", site: "https://www.bybit.com", desk: "marches", pattern: /\bbybit\b/i },
  { id: "hyperliquid", name: "Hyperliquid", sector: "Plateformes", blurb: "Plateforme de dérivés onchain.", site: "https://hyperliquid.xyz", desk: "altcoins", pattern: /\b(hyperliquid|hype token)\b/i },
  { id: "blackrock", name: "BlackRock", sector: "Finance", blurb: "Gestionnaire de l'ETF IBIT.", site: "https://www.blackrock.com", desk: "marches", pattern: /\b(blackrock|ibit)\b/i },
  { id: "fidelity", name: "Fidelity", sector: "Finance", blurb: "ETF FBTC, conservation.", site: "https://www.fidelitydigitalassets.com", desk: "marches", pattern: /\b(fidelity|fbtc)\b/i },
  { id: "grayscale", name: "Grayscale", sector: "Finance", blurb: "Fonds et ETF crypto.", site: "https://www.grayscale.com", desk: "marches", pattern: /\b(grayscale|gbtc)\b/i },
  { id: "strategy", name: "Strategy", sector: "Finance", blurb: "Ex-MicroStrategy, trésorerie en bitcoin.", site: "https://www.strategy.com", desk: "marches", pattern: /\b(microstrategy|michael saylor|saylor|strategy inc|mstr)\b/i },
  { id: "tether", name: "Tether", sector: "Émetteurs", blurb: "Émetteur de l'USDT.", site: "https://tether.to", desk: "altcoins", pattern: /\b(tether|usdt)\b/i },
  { id: "circle", name: "Circle", sector: "Émetteurs", blurb: "Émetteur de l'USDC et de l'EURC.", site: "https://www.circle.com", desk: "altcoins", pattern: /\b(circle internet|usdc|eurc)\b/i, exact: /\bCircle\b/ },
  { id: "ethereum-fdn", name: "Ethereum Foundation", sector: "Protocoles", blurb: "Recherche et soutien d'Ethereum.", site: "https://ethereum.foundation", desk: "altcoins", pattern: /\b(ethereum foundation|vitalik|buterin)\b/i },
  { id: "solana", name: "Solana", sector: "Protocoles", blurb: "Blockchain à haut débit.", site: "https://solana.com", desk: "altcoins", pattern: /\bsolana\b/i },
  { id: "ripple", name: "Ripple", sector: "Protocoles", blurb: "Paiements, XRP Ledger.", site: "https://ripple.com", desk: "altcoins", pattern: /\b(ripple|xrp)\b/i },
  { id: "cardano", name: "Cardano", sector: "Protocoles", blurb: "Blockchain proof-of-stake.", site: "https://cardano.org", desk: "altcoins", pattern: /\bcardano\b/i },
  { id: "chainlink", name: "Chainlink", sector: "Protocoles", blurb: "Oracles de données.", site: "https://chain.link", desk: "altcoins", pattern: /\bchainlink\b/i },
  { id: "uniswap", name: "Uniswap", sector: "Protocoles", blurb: "Échange décentralisé.", site: "https://uniswap.org", desk: "altcoins", pattern: /\buniswap\b/i },
  { id: "sec", name: "SEC", sector: "Régulateurs", blurb: "Gendarme boursier américain.", site: "https://www.sec.gov", desk: "regulation", pattern: /\b(securities and exchange commission|paul atkins)\b/i, exact: /\bSEC\b/ },
  { id: "cftc", name: "CFTC", sector: "Régulateurs", blurb: "Régulateur américain des dérivés.", site: "https://www.cftc.gov", desk: "regulation", pattern: /\bcftc\b/i },
  { id: "fed", name: "Fed", sector: "Régulateurs", blurb: "Banque centrale américaine.", site: "https://www.federalreserve.gov", desk: "marches", pattern: /\b(federal reserve|fomc|réserve fédérale|jerome powell|powell)\b/i, exact: /\bFed\b/ },
  { id: "esma", name: "ESMA", sector: "Régulateurs", blurb: "Autorité européenne des marchés.", site: "https://www.esma.europa.eu", desk: "regulation", pattern: /\besma\b/i },
  { id: "amf", name: "AMF", sector: "Régulateurs", blurb: "Autorité française des marchés.", site: "https://www.amf-france.org", desk: "regulation", pattern: /\b(autorité des marchés financiers)\b/i, exact: /\bAMF\b/ },
  { id: "bce", name: "BCE", sector: "Régulateurs", blurb: "Banque centrale européenne, euro numérique.", site: "https://www.ecb.europa.eu", desk: "regulation", pattern: /\b(european central bank|banque centrale européenne|christine lagarde|euro numérique|digital euro)\b/i, exact: /\b(ECB|BCE)\b/ },
  { id: "trump", name: "Trump", sector: "Politique", blurb: "Administration américaine, World Liberty.", site: "https://www.whitehouse.gov", desk: "regulation", pattern: /\b(trump|world liberty)\b/i },
  { id: "salvador", name: "Salvador", sector: "Politique", blurb: "Bitcoin monnaie légale depuis 2021.", site: "https://bitcoin.gob.sv", desk: "bitcoin", pattern: /\b(el salvador|salvador|bukele)\b/i },
];

export function matchActors(text: string): string[] {
  const found: string[] = [];
  for (const actor of ACTORS) {
    if (actor.pattern.test(text) || actor.exact?.test(text)) found.push(actor.id);
  }
  return found;
}

export function actorById(id: string): Actor | undefined {
  return ACTORS.find((actor) => actor.id === id);
}
