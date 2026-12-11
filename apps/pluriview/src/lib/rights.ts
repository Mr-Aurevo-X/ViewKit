/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { FEEDS } from "./feeds";
import type { MessageKey } from "../i18n/messages";
import type { DeskId } from "./types";

export type SourceRow = {
  id: string;
  name: string;
  kind: "feed" | "service";
  desk: DeskId | null;
  url: string;
  host: string;
  /** Clé du texte des conditions, traduit dans les trois langues. */
  terms: MessageKey;
};

/** Services lus par l'app en dehors des flux du Journal. */
export const SERVICE_SOURCES: SourceRow[] = [
  {
    id: "yahoo",
    name: "Yahoo Finance",
    kind: "service",
    desk: null,
    url: "https://finance.yahoo.com",
    host: "query1.finance.yahoo.com",
    terms: "termsYahoo",
  },
  {
    id: "ecb",
    name: "Banque centrale européenne",
    kind: "service",
    desk: null,
    url: "https://data.ecb.europa.eu",
    host: "data-api.ecb.europa.eu",
    terms: "termsEcb",
  },
  {
    id: "mymemory",
    name: "MyMemory",
    kind: "service",
    desk: null,
    url: "https://mymemory.translated.net",
    host: "api.mymemory.translated.net",
    terms: "termsMymemory",
  },
  {
    id: "releases",
    name: "PluriView-Releases (GitHub)",
    kind: "service",
    desk: null,
    url: "https://github.com/Mr-Aurevo-X/PluriView-Releases",
    host: "github.com",
    terms: "termsGithub",
  },
];

export function sourceRows(): SourceRow[] {
  const feeds = FEEDS.map<SourceRow>((feed) => ({
    id: feed.id,
    name: feed.outlet,
    kind: "feed",
    desk: feed.desk,
    url: feed.homepage,
    host: new URL(feed.url).hostname,
    terms: "termsFeed",
  }));
  return [...feeds, ...SERVICE_SOURCES];
}
