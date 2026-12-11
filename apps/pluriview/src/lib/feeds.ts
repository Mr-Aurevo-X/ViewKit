/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { fnv1a } from "./text";
import type { CustomFeed, DeskId, FeedConfig, FeedLanguage } from "./types";


/** Flux du Journal. Chaque URL est vérifiée et notée dans docs/sources.md avant d'entrer ici. */
export const FEEDS: FeedConfig[] = [
  { id: "rtbf-belgique", outlet: "RTBF", url: "https://rss.rtbf.be/article/rss/rtbfinfo_belgique.xml", homepage: "https://www.rtbf.be", desk: "be", category: "politique", language: "fr", kind: "presse", weight: 1.05, limit: 12 },
  { id: "lalibre-belgique", outlet: "La Libre Belgique", url: "https://www.lalibre.be/arc/outboundfeeds/rss/section/belgique/?outputType=xml", homepage: "https://www.lalibre.be", desk: "be", category: "politique", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "dhnet-belgique", outlet: "La DH", url: "https://www.dhnet.be/arc/outboundfeeds/rss/section/actu/belgique/?outputType=xml", homepage: "https://www.dhnet.be", desk: "be", category: "societe", language: "fr", kind: "presse", weight: 0.9, limit: 12 },
  { id: "lavenir-belgique", outlet: "L'Avenir", url: "https://www.lavenir.net/arc/outboundfeeds/rss/section/actu/belgique/?outputType=xml", homepage: "https://www.lavenir.net", desk: "be", category: "societe", language: "fr", kind: "presse", weight: 0.9, limit: 12 },
  { id: "7sur7-belgique", outlet: "7sur7", url: "https://www.7sur7.be/belgique/rss.xml", homepage: "https://www.7sur7.be", desk: "be", category: "societe", language: "fr", kind: "presse", weight: 0.85, limit: 12 },
  { id: "levif-belgique", outlet: "Le Vif", url: "https://www.levif.be/belgique/feed/", homepage: "https://www.levif.be", desk: "be", category: "politique", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "lecho-politique", outlet: "L'Echo", url: "https://www.lecho.be/rss/politique_belgique.xml", homepage: "https://www.lecho.be", desk: "be", category: "politique", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "hln-binnenland", outlet: "HLN", url: "https://www.hln.be/binnenland/rss.xml", homepage: "https://www.hln.be", desk: "be", category: "societe", language: "nl", kind: "presse", weight: 0.85, limit: 12 },
  { id: "tijd-politiek", outlet: "De Tijd", url: "https://www.tijd.be/rss/politiek_belgie.xml", homepage: "https://www.tijd.be", desk: "be", category: "politique", language: "nl", kind: "presse", weight: 1, limit: 12 },
  { id: "bruzz", outlet: "BRUZZ", url: "https://www.bruzz.be/rss.xml", homepage: "https://www.bruzz.be", desk: "be", category: "societe", language: "nl", kind: "presse", weight: 0.9, limit: 12 },
  { id: "lemonde-politique", outlet: "Le Monde", url: "https://www.lemonde.fr/politique/rss_full.xml", homepage: "https://www.lemonde.fr/politique/", desk: "fr", category: "politique", language: "fr", kind: "presse", weight: 1.05, limit: 12 },
  { id: "lemonde-societe", outlet: "Le Monde", url: "https://www.lemonde.fr/societe/rss_full.xml", homepage: "https://www.lemonde.fr/societe/", desk: "fr", category: "societe", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "franceinfo-politique", outlet: "franceinfo", url: "https://www.francetvinfo.fr/politique.rss", homepage: "https://www.francetvinfo.fr/politique/", desk: "fr", category: "politique", language: "fr", kind: "presse", weight: 1.05, limit: 12 },
  { id: "franceinfo-societe", outlet: "franceinfo", url: "https://www.francetvinfo.fr/societe.rss", homepage: "https://www.francetvinfo.fr/societe/", desk: "fr", category: "societe", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "liberation-politique", outlet: "Libération", url: "https://www.liberation.fr/arc/outboundfeeds/rss-all/category/politique/?outputType=xml", homepage: "https://www.liberation.fr/politique/", desk: "fr", category: "politique", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "figaro-politique", outlet: "Le Figaro", url: "https://www.lefigaro.fr/rss/figaro_politique.xml", homepage: "https://www.lefigaro.fr/politique", desk: "fr", category: "politique", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "20minutes-politique", outlet: "20 Minutes", url: "https://www.20minutes.fr/feeds/rss-politique.xml", homepage: "https://www.20minutes.fr/politique/", desk: "fr", category: "politique", language: "fr", kind: "presse", weight: 0.85, limit: 12 },
  { id: "ouestfrance-france", outlet: "Ouest-France", url: "https://www.ouest-france.fr/rss/france", homepage: "https://www.ouest-france.fr", desk: "fr", category: "societe", language: "fr", kind: "presse", weight: 0.9, limit: 12 },
  { id: "lcp", outlet: "LCP", url: "https://lcp.fr/rss.xml", homepage: "https://lcp.fr", desk: "fr", category: "institutions", language: "fr", kind: "specialiste", weight: 1, limit: 12 },
  { id: "humanite-politique", outlet: "L'Humanité", url: "https://www.humanite.fr/sections/politique/feed", homepage: "https://www.humanite.fr/sections/politique", desk: "fr", category: "politique", language: "fr", kind: "presse", weight: 0.9, limit: 12 },
  { id: "rtl-lu", outlet: "RTL Lëtzebuerg", url: "https://www.rtl.lu/rss/national", homepage: "https://www.rtl.lu", desk: "lu", category: "societe", language: "lb", kind: "presse", weight: 1.05, limit: 12 },
  { id: "wort-lux", outlet: "Luxemburger Wort", url: "https://www.wort.lu/luxemburg/rss", homepage: "https://www.wort.lu/luxemburg", desk: "lu", category: "societe", language: "de", kind: "presse", weight: 1, limit: 12 },
  { id: "wort-politik", outlet: "Luxemburger Wort", url: "https://www.wort.lu/politik/rss", homepage: "https://www.wort.lu/politik", desk: "lu", category: "politique", language: "de", kind: "presse", weight: 1, limit: 12 },
  { id: "virgule-lux", outlet: "Virgule", url: "https://www.virgule.lu/luxembourg/rss", homepage: "https://www.virgule.lu/luxembourg", desk: "lu", category: "societe", language: "fr", kind: "presse", weight: 0.9, limit: 12 },
  { id: "luxtimes-lux", outlet: "Luxembourg Times", url: "https://www.luxtimes.lu/luxembourg/rss", homepage: "https://www.luxtimes.lu/luxembourg", desk: "lu", category: "societe", language: "en", kind: "presse", weight: 0.9, limit: 12 },
  { id: "reporter", outlet: "Reporter.lu", url: "https://www.reporter.lu/feed/", homepage: "https://www.reporter.lu", desk: "lu", category: "politique", language: "de", kind: "presse", weight: 1, limit: 12 },
  { id: "europarl-press", outlet: "Parlement européen", url: "https://www.europarl.europa.eu/rss/doc/press-releases/fr.xml", homepage: "https://www.europarl.europa.eu/news/fr/press-room", desk: "eu", category: "institutions", language: "fr", kind: "officielle", weight: 1.1, limit: 8 },
  { id: "consilium", outlet: "Conseil de l'UE", url: "https://www.consilium.europa.eu/en/rss/pressreleases.ashx", homepage: "https://www.consilium.europa.eu/en/press/press-releases/", desk: "eu", category: "institutions", language: "en", kind: "officielle", weight: 1.1, limit: 8 },
  { id: "commission", outlet: "Commission européenne", url: "https://ec.europa.eu/commission/presscorner/api/rss?language=en", homepage: "https://ec.europa.eu/commission/presscorner/", desk: "eu", category: "institutions", language: "en", kind: "officielle", weight: 1.1, limit: 8 },
  { id: "ecb-press", outlet: "Banque centrale européenne", url: "https://www.ecb.europa.eu/rss/press.html", homepage: "https://www.ecb.europa.eu/press/", desk: "eu", category: "economie", language: "en", kind: "officielle", weight: 1.1, limit: 8 },
  { id: "euractiv-fr", outlet: "Euractiv France", url: "https://www.euractiv.fr/feed/", homepage: "https://www.euractiv.fr", desk: "eu", category: "politique", language: "fr", kind: "specialiste", weight: 1, limit: 12 },
  { id: "euractiv", outlet: "Euractiv", url: "https://www.euractiv.com/feed/", homepage: "https://www.euractiv.com", desk: "eu", category: "politique", language: "en", kind: "specialiste", weight: 1, limit: 12 },
  { id: "touteleurope", outlet: "Toute l'Europe", url: "https://www.touteleurope.eu/feed/", homepage: "https://www.touteleurope.eu", desk: "eu", category: "institutions", language: "fr", kind: "specialiste", weight: 0.9, limit: 12 },
  { id: "lemonde-international", outlet: "Le Monde", url: "https://www.lemonde.fr/international/rss_full.xml", homepage: "https://www.lemonde.fr/international/", desk: "world", category: "international", language: "fr", kind: "presse", weight: 1.05, limit: 12 },
  { id: "franceinfo-monde", outlet: "franceinfo", url: "https://www.francetvinfo.fr/monde.rss", homepage: "https://www.francetvinfo.fr/monde/", desk: "world", category: "international", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "liberation-international", outlet: "Libération", url: "https://www.liberation.fr/arc/outboundfeeds/rss-all/category/international/?outputType=xml", homepage: "https://www.liberation.fr/international/", desk: "world", category: "international", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "lalibre-international", outlet: "La Libre Belgique", url: "https://www.lalibre.be/arc/outboundfeeds/rss/section/international/?outputType=xml", homepage: "https://www.lalibre.be/international/", desk: "world", category: "international", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "rtbf-monde", outlet: "RTBF", url: "https://rss.rtbf.be/article/rss/rtbfinfo_monde.xml", homepage: "https://www.rtbf.be", desk: "world", category: "international", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "rfi", outlet: "RFI", url: "https://www.rfi.fr/fr/rss", homepage: "https://www.rfi.fr/fr/", desk: "world", category: "international", language: "fr", kind: "presse", weight: 1, limit: 12 },
  { id: "bbc-world", outlet: "BBC News", url: "https://feeds.bbci.co.uk/news/world/rss.xml", homepage: "https://www.bbc.com/news/world", desk: "world", category: "international", language: "en", kind: "presse", weight: 1, limit: 12 },
  { id: "guardian-world", outlet: "The Guardian", url: "https://www.theguardian.com/world/rss", homepage: "https://www.theguardian.com/world", desk: "world", category: "international", language: "en", kind: "presse", weight: 1, limit: 12 },
  { id: "dw-world", outlet: "DW", url: "https://rss.dw.com/rdf/rss-en-world", homepage: "https://www.dw.com/en/world", desk: "world", category: "international", language: "en", kind: "presse", weight: 1, limit: 12 },
  { id: "aljazeera", outlet: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", homepage: "https://www.aljazeera.com", desk: "world", category: "international", language: "en", kind: "presse", weight: 0.95, limit: 12 },
];

export const MAX_CUSTOM_FEEDS = 30;

const CUSTOM_ID = /^custom-[0-9a-f]{8}$/;
const CUSTOM_DESKS: DeskId[] = ["be", "fr", "lu", "eu", "world"];
const CUSTOM_LANGUAGES: FeedLanguage[] = ["fr", "nl", "de", "en", "lb"];

/** Adresse de flux acceptée : https, sans identifiants ni port. Le backend refait ses propres contrôles. */
export function customFeedUrl(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname.includes(".")) return null;
  url.hash = "";
  return url.toString();
}

export function isCustomFeed(value: unknown): value is CustomFeed {
  if (!value || typeof value !== "object") return false;
  const feed = value as CustomFeed;
  return (
    typeof feed.id === "string" &&
    CUSTOM_ID.test(feed.id) &&
    typeof feed.outlet === "string" &&
    feed.outlet.trim().length > 0 &&
    feed.outlet.length <= 60 &&
    typeof feed.url === "string" &&
    customFeedUrl(feed.url) === feed.url &&
    CUSTOM_DESKS.includes(feed.desk) &&
    CUSTOM_LANGUAGES.includes(feed.language)
  );
}

export type NewFeedError = "url" | "duplicate" | "full";

/** Prépare un flux ajouté à la main. Le nom vient du domaine si l'utilisateur n'en donne pas. */
export function makeCustomFeed(
  input: { url: string; outlet: string; desk: DeskId; language: FeedLanguage },
  existing: CustomFeed[],
): CustomFeed | NewFeedError {
  const url = customFeedUrl(input.url);
  if (!url) return "url";
  if (existing.length >= MAX_CUSTOM_FEEDS) return "full";
  if (existing.some((feed) => feed.url === url) || FEEDS.some((feed) => feed.url === url)) return "duplicate";
  const outlet = input.outlet.trim().slice(0, 60) || new URL(url).hostname.replace(/^www\./, "");
  return { id: `custom-${fnv1a(url)}`, outlet, url, desk: input.desk, language: input.language };
}

function fromCustom(feed: CustomFeed): FeedConfig {
  return {
    id: feed.id,
    outlet: feed.outlet,
    url: feed.url,
    homepage: new URL(feed.url).origin,
    desk: feed.desk,
    category: feed.desk === "world" ? "international" : "societe",
    language: feed.language,
    kind: "presse",
    weight: 0.9,
    limit: 12,
  };
}

/** Flux à lire : la liste fournie moins les sources coupées, plus les flux ajoutés. */
export function activeFeeds(settings: { disabledFeeds: string[]; customFeeds: CustomFeed[] }): FeedConfig[] {
  const off = new Set(settings.disabledFeeds);
  return [...FEEDS.filter((feed) => !off.has(feed.id)), ...settings.customFeeds.filter(isCustomFeed).map(fromCustom)];
}

/** Empreinte de la liste lue : le cache n'est réutilisé que pour la même liste. */
export function feedsKey(feeds: FeedConfig[]): string {
  return fnv1a(feeds.map((feed) => `${feed.id}|${feed.url}|${feed.desk}`).join("|"));
}
