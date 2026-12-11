// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import type { CustomFeed, DeskId, FeedConfig, FeedLanguage } from "./types";

const press = 12;
const official = 8;
const analysis = 6;

/** Garde les communiqués des régulateurs qui parlent de crypto. */
const CRYPTO =
  /\b(crypto|cryptos|crypto-actifs?|crypto-assets?|cryptoassets?|digital assets?|actifs numériques|bitcoin|btc|ether|ethereum|stablecoins?|blockchain|tokens?|tokeni[sz]ation|defi|mica|psan|casps?|virtual currenc(y|ies)|monnaies? virtuelles?)\b/i;

export const FEEDS: FeedConfig[] = [
  // Marchés
  { id: "coindesk", outlet: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/", homepage: "https://www.coindesk.com", desk: "marches", category: "marches", language: "en", kind: "presse", weight: 1.1, limit: press },
  { id: "cointelegraph", outlet: "Cointelegraph", url: "https://cointelegraph.com/rss", homepage: "https://cointelegraph.com", desk: "marches", category: "marches", language: "en", kind: "presse", weight: 0.9, limit: press },
  { id: "theblock", outlet: "The Block", url: "https://www.theblock.co/rss.xml", homepage: "https://www.theblock.co", desk: "marches", category: "industrie", language: "en", kind: "presse", weight: 1.1, limit: press },
  { id: "decrypt", outlet: "Decrypt", url: "https://decrypt.co/feed", homepage: "https://decrypt.co", desk: "marches", category: "marches", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "dlnews", outlet: "DL News", url: "https://www.dlnews.com/arc/outboundfeeds/rss/", homepage: "https://www.dlnews.com", desk: "marches", category: "industrie", language: "en", kind: "presse", weight: 1.05, limit: press },
  { id: "unchained", outlet: "Unchained", url: "https://unchainedcrypto.com/feed/", homepage: "https://unchainedcrypto.com", desk: "marches", category: "marches", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "cryptoslate", outlet: "CryptoSlate", url: "https://cryptoslate.com/feed/", homepage: "https://cryptoslate.com", desk: "marches", category: "marches", language: "en", kind: "presse", weight: 0.85, limit: press },
  { id: "protos", outlet: "Protos", url: "https://protos.com/feed/", homepage: "https://protos.com", desk: "marches", category: "industrie", language: "en", kind: "presse", weight: 0.95, limit: press },
  { id: "cryptopotato", outlet: "CryptoPotato", url: "https://cryptopotato.com/feed/", homepage: "https://cryptopotato.com", desk: "marches", category: "marches", language: "en", kind: "presse", weight: 0.75, limit: press },
  { id: "journalducoin", outlet: "Journal du Coin", url: "https://journalducoin.com/feed/", homepage: "https://journalducoin.com", desk: "marches", category: "marches", language: "fr", kind: "presse", weight: 0.9, limit: press },
  { id: "cryptoast", outlet: "Cryptoast", url: "https://cryptoast.fr/feed/", homepage: "https://cryptoast.fr", desk: "marches", category: "marches", language: "fr", kind: "presse", weight: 0.95, limit: press },
  { id: "cointribune", outlet: "Cointribune", url: "https://www.cointribune.com/feed/", homepage: "https://www.cointribune.com", desk: "marches", category: "marches", language: "fr", kind: "presse", weight: 0.8, limit: press },
  { id: "coinacademy", outlet: "Coin Academy", url: "https://coinacademy.fr/feed/", homepage: "https://coinacademy.fr", desk: "marches", category: "marches", language: "fr", kind: "presse", weight: 0.8, limit: press },
  { id: "btc-echo", outlet: "BTC-Echo", url: "https://www.btc-echo.de/feed/", homepage: "https://www.btc-echo.de", desk: "marches", category: "marches", language: "de", kind: "presse", weight: 0.85, limit: official },

  // Bitcoin
  { id: "ct-bitcoin", outlet: "Cointelegraph", url: "https://cointelegraph.com/rss/tag/bitcoin", homepage: "https://cointelegraph.com/tags/bitcoin", desk: "bitcoin", category: "bitcoin", language: "en", kind: "presse", weight: 0.9, limit: press },
  { id: "bitcoinmagazine", outlet: "Bitcoin Magazine", url: "https://bitcoinmagazine.com/feed", homepage: "https://bitcoinmagazine.com", desk: "bitcoin", category: "bitcoin", language: "en", kind: "specialiste", weight: 1, limit: press },
  { id: "bitcoinist", outlet: "Bitcoinist", url: "https://bitcoinist.com/feed/", homepage: "https://bitcoinist.com", desk: "bitcoin", category: "bitcoin", language: "en", kind: "presse", weight: 0.75, limit: press },
  { id: "newsbtc", outlet: "NewsBTC", url: "https://www.newsbtc.com/feed/", homepage: "https://www.newsbtc.com", desk: "bitcoin", category: "bitcoin", language: "en", kind: "presse", weight: 0.7, limit: press },
  { id: "bitcoinfr", outlet: "bitcoin.fr", url: "https://bitcoin.fr/feed/", homepage: "https://bitcoin.fr", desk: "bitcoin", category: "bitcoin", language: "fr", kind: "specialiste", weight: 0.95, limit: press },
  { id: "optech", outlet: "Bitcoin Optech", url: "https://bitcoinops.org/feed.xml", homepage: "https://bitcoinops.org", desk: "bitcoin", category: "technique", language: "en", kind: "specialiste", weight: 1.1, limit: 4, maxDays: 30 },

  // Ethereum & altcoins
  { id: "ct-ethereum", outlet: "Cointelegraph", url: "https://cointelegraph.com/rss/tag/ethereum", homepage: "https://cointelegraph.com/tags/ethereum", desk: "altcoins", category: "ethereum", language: "en", kind: "presse", weight: 0.9, limit: press },
  { id: "ethereum-blog", outlet: "Ethereum Foundation", url: "https://blog.ethereum.org/feed.xml", homepage: "https://blog.ethereum.org", desk: "altcoins", category: "ethereum", language: "en", kind: "officielle", weight: 1.15, limit: 6, maxDays: 30 },
  { id: "defiant", outlet: "The Defiant", url: "https://thedefiant.io/api/feed", homepage: "https://thedefiant.io", desk: "altcoins", category: "defi", language: "en", kind: "specialiste", weight: 1, limit: press },
  { id: "utoday", outlet: "U.Today", url: "https://u.today/rss", homepage: "https://u.today", desk: "altcoins", category: "altcoins", language: "en", kind: "presse", weight: 0.7, limit: press },

  // Régulation
  { id: "ct-regulation", outlet: "Cointelegraph", url: "https://cointelegraph.com/rss/tag/regulation", homepage: "https://cointelegraph.com/tags/regulation", desk: "regulation", category: "regulation", language: "en", kind: "presse", weight: 0.95, limit: press },
  { id: "sec", outlet: "SEC", url: "https://www.sec.gov/news/pressreleases.rss", homepage: "https://www.sec.gov/newsroom", desk: "regulation", category: "etats-unis", language: "en", kind: "officielle", weight: 1.2, limit: official, filter: CRYPTO, maxDays: 30 },
  { id: "amf", outlet: "AMF", url: "https://www.amf-france.org/fr/flux-rss/display/21", homepage: "https://www.amf-france.org/fr/actualites-publications", desk: "regulation", category: "france", language: "fr", kind: "officielle", weight: 1.2, limit: official, filter: CRYPTO, maxDays: 45 },
  { id: "esma", outlet: "ESMA", url: "https://www.esma.europa.eu/rss.xml", homepage: "https://www.esma.europa.eu", desk: "regulation", category: "europe", language: "en", kind: "officielle", weight: 1.2, limit: official, filter: CRYPTO, maxDays: 30 },

  // Analyses de marché (onglet Pros, hors journal)
  { id: "coinmetrics", outlet: "Coin Metrics", url: "https://coinmetrics.substack.com/feed", homepage: "https://coinmetrics.io/state-of-the-network/", desk: "analyses", category: "on-chain", language: "en", kind: "analyse", weight: 1.1, limit: analysis, maxDays: 60, stance: "donnees" },
  { id: "ecoinometrics", outlet: "Ecoinometrics", url: "https://ecoinometrics.substack.com/feed", homepage: "https://ecoinometrics.substack.com", desk: "analyses", category: "macro", language: "en", kind: "analyse", weight: 1, limit: 8, maxDays: 45, stance: "independant" },
  { id: "hayes", outlet: "Arthur Hayes", url: "https://cryptohayes.medium.com/feed", homepage: "https://cryptohayes.medium.com", desk: "analyses", category: "macro", language: "en", kind: "analyse", weight: 1, limit: 4, maxDays: 120, stance: "exchange" },
  { id: "coinshares", outlet: "CoinShares Research", url: "https://blog.coinshares.com/feed", homepage: "https://coinshares.com/research", desk: "analyses", category: "flux", language: "en", kind: "analyse", weight: 1.05, limit: analysis, maxDays: 365, stance: "fonds" },
  { id: "lynalden", outlet: "Lyn Alden", url: "https://www.lynalden.com/feed/", homepage: "https://www.lynalden.com", desk: "analyses", category: "macro", language: "en", kind: "analyse", weight: 1, limit: 3, maxDays: 365, stance: "independant" },
  { id: "ark", outlet: "ARK Invest", url: "https://ark-invest.com/feed", homepage: "https://ark-invest.com/articles", desk: "analyses", category: "recherche", language: "en", kind: "analyse", weight: 0.95, limit: 4, maxDays: 365, filter: CRYPTO, stance: "fonds" },
  { id: "bis", outlet: "BRI · BIS", url: "https://www.bis.org/doclist/bis_fsi_publs.rss", homepage: "https://www.bis.org/topic/fintech/crypto.htm", desk: "analyses", category: "recherche", language: "en", kind: "analyse", weight: 1.05, limit: 4, maxDays: 365, filter: CRYPTO, stance: "institution" },
  { id: "citationneeded", outlet: "Molly White", url: "https://www.citationneeded.news/rss/", homepage: "https://www.citationneeded.news", desk: "analyses", category: "critique", language: "en", kind: "analyse", weight: 1, limit: 4, maxDays: 120, filter: CRYPTO, stance: "sceptique" },
  { id: "davidgerard", outlet: "David Gerard", url: "https://davidgerard.co.uk/blockchain/feed/", homepage: "https://davidgerard.co.uk/blockchain/", desk: "analyses", category: "critique", language: "en", kind: "analyse", weight: 0.95, limit: 4, maxDays: 120, stance: "sceptique" },
];

export const MAX_CUSTOM_FEEDS = 20;
const CUSTOM_DESKS: DeskId[] = ["marches", "bitcoin", "altcoins", "regulation", "analyses"];
const LANGUAGES: FeedLanguage[] = ["fr", "en", "de"];

/**
 * Vérifie l'adresse d'une source ajoutée : HTTPS, un nom de domaine, ni port ni identifiants.
 * L'application refait ces contrôles côté Rust et refuse en plus les adresses privées.
 */
export function customFeedUrl(raw: string): string | null {
  const text = raw.trim();
  if (text.length === 0 || text.length > 500) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (url.protocol !== "https:" || url.port !== "" || url.username !== "" || url.password !== "") return null;
  if (!host.includes(".") || host.startsWith("[") || /^[0-9.]+$/.test(host)) return null;
  if (host === "localhost" || /\.(localhost|local|internal)$/.test(host)) return null;
  url.hash = "";
  return url.toString();
}

export function isCustomFeed(value: unknown): value is CustomFeed {
  if (!value || typeof value !== "object") return false;
  const feed = value as CustomFeed;
  return (
    typeof feed.id === "string" &&
    /^custom-[a-z0-9]{1,16}$/.test(feed.id) &&
    typeof feed.outlet === "string" &&
    feed.outlet.trim().length > 0 &&
    feed.outlet.length <= 60 &&
    typeof feed.url === "string" &&
    customFeedUrl(feed.url) === feed.url &&
    CUSTOM_DESKS.includes(feed.desk) &&
    LANGUAGES.includes(feed.language)
  );
}

export function customToConfig(feed: CustomFeed): FeedConfig {
  return {
    id: feed.id,
    outlet: feed.outlet,
    url: feed.url,
    homepage: new URL(feed.url).origin,
    desk: feed.desk,
    category: feed.desk === "analyses" ? "recherche" : feed.desk,
    language: feed.language,
    kind: feed.desk === "analyses" ? "analyse" : "presse",
    weight: 0.9,
    limit: press,
    maxDays: feed.desk === "analyses" ? 120 : undefined,
    custom: true,
  };
}

/** Sources lues : les intégrées non coupées, puis celles du lecteur. */
export function activeFeeds(disabled: string[], custom: CustomFeed[]): FeedConfig[] {
  const off = new Set(disabled);
  const builtIn = FEEDS.filter((feed) => !off.has(feed.id));
  const known = new Set(builtIn.map((feed) => feed.url));
  const extra = custom.filter((feed) => !off.has(feed.id) && !known.has(feed.url)).map(customToConfig);
  return [...builtIn, ...extra];
}

/** Empreinte d'un jeu de sources, pour ne pas resservir un cache lu avec d'autres. */
export function feedsKey(feeds: FeedConfig[]): string {
  return feeds.map((feed) => `${feed.id}=${feed.url}`).sort().join("|");
}
