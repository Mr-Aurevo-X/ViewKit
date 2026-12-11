// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { MAX_CUSTOM_FEEDS, isCustomFeed } from "./feeds";
import type { DeskId, FeedLanguage, ReaderSettings, ThemeId, UiLang, ViewId } from "./types";

export const STORAGE_KEY = "cryptoview.v1";

const THEMES: ThemeId[] = ["void", "clair", "journal"];
const VIEWS: ViewId[] = ["journal", "cours", "fiches", "pros", "semaine", "acteurs", "suivis", "glossaire", "charte", "reglages"];
const DESKS: Array<ReaderSettings["desk"]> = ["une", "marches", "bitcoin", "altcoins", "regulation"];
const DAYS = [3, 7, 14] as const;
const LANGUAGES: FeedLanguage[] = ["fr", "en", "de"];

export const DEFAULT_SETTINGS: ReaderSettings = {
  ui: "fr",
  theme: "void",
  view: "journal",
  desk: "une",
  category: null,
  actor: null,
  query: "",
  days: 7,
  essential: false,
  languages: ["fr", "en", "de"],
  follows: [],
  read: [],
  coin: "bitcoin",
  watch: ["bitcoin", "ethereum"],
  disabledFeeds: [],
  customFeeds: [],
};

const COIN_ID = /^[a-z0-9-]{1,64}$/;
const FEED_ID = /^[a-z0-9-]{1,64}$/;

function isDesk(value: unknown): value is ReaderSettings["desk"] {
  return typeof value === "string" && DESKS.includes(value as ReaderSettings["desk"]);
}

export function loadSettings(raw: string | null): ReaderSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
    const languages = Array.isArray(parsed.languages)
      ? parsed.languages.filter((language): language is FeedLanguage => LANGUAGES.includes(language as FeedLanguage))
      : DEFAULT_SETTINGS.languages;
    const follows = Array.isArray(parsed.follows)
      ? parsed.follows.filter(
          (follow): follow is ReaderSettings["follows"][number] =>
            Boolean(follow) &&
            typeof follow.id === "string" &&
            typeof follow.title === "string" &&
            typeof follow.sources === "number",
        )
      : [];
    const read = Array.isArray(parsed.read) ? parsed.read.filter((id): id is string => typeof id === "string").slice(0, 500) : [];
    const ui: UiLang = parsed.ui === "en" ? "en" : "fr";
    return {
      ui,
      theme: THEMES.includes(parsed.theme as ThemeId) ? (parsed.theme as ThemeId) : "void",
      view: VIEWS.includes(parsed.view as ViewId) ? (parsed.view as ViewId) : "journal",
      desk: isDesk(parsed.desk) ? parsed.desk : "une",
      category: typeof parsed.category === "string" ? parsed.category : null,
      actor: typeof parsed.actor === "string" ? parsed.actor : null,
      query: typeof parsed.query === "string" ? parsed.query.slice(0, 160) : "",
      days: DAYS.includes(parsed.days as (typeof DAYS)[number]) ? (parsed.days as ReaderSettings["days"]) : 7,
      essential: Boolean(parsed.essential),
      languages: languages.length > 0 ? languages : DEFAULT_SETTINGS.languages,
      follows: follows.slice(0, 200),
      read,
      coin: typeof parsed.coin === "string" && COIN_ID.test(parsed.coin) ? parsed.coin : DEFAULT_SETTINGS.coin,
      watch: Array.isArray(parsed.watch)
        ? parsed.watch.filter((id): id is string => typeof id === "string" && COIN_ID.test(id)).slice(0, 50)
        : DEFAULT_SETTINGS.watch,
      disabledFeeds: Array.isArray(parsed.disabledFeeds)
        ? parsed.disabledFeeds.filter((id): id is string => typeof id === "string" && FEED_ID.test(id)).slice(0, 200)
        : [],
      customFeeds: Array.isArray(parsed.customFeeds) ? parsed.customFeeds.filter(isCustomFeed).slice(0, MAX_CUSTOM_FEEDS) : [],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function isKnownDesk(value: string): value is DeskId {
  return value === "marches" || value === "bitcoin" || value === "altcoins" || value === "regulation";
}
