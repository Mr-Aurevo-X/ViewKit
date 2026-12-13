/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { FEEDS, MAX_CUSTOM_FEEDS, isCustomFeed } from "./feeds";
import type { DeskId, FeedLanguage, ReaderSettings, ThemeId, UiLang, ViewId } from "./types";
import { UPDATE_EVERY, defaultUpdateEvery, type UpdateEvery } from "./updates";

export const STORAGE_KEY = "pluriview.v1";

const THEMES: ThemeId[] = ["void", "clair", "journal"];
const VIEWS: ViewId[] = ["journal", "bourse", "suivis", "glossaire", "charte", "reglages"];
const DESKS: Array<ReaderSettings["desk"]> = ["une", "be", "fr", "lu", "eu", "world"];
const DAYS = [3, 7, 14] as const;
const LANGUAGES: FeedLanguage[] = ["fr", "nl", "de", "en", "lb"];

export const DEFAULT_SETTINGS: ReaderSettings = {
  ui: "fr",
  theme: "void",
  view: "journal",
  desk: "une",
  category: null,
  query: "",
  days: 7,
  essential: false,
  languages: ["fr", "nl", "de", "en", "lb"],
  follows: [],
  read: [],
  updateEvery: defaultUpdateEvery(),
  disabledFeeds: [],
  customFeeds: [],
};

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
    const known = new Set(FEEDS.map((feed) => feed.id));
    const disabledFeeds = Array.isArray(parsed.disabledFeeds)
      ? [...new Set(parsed.disabledFeeds.filter((id): id is string => typeof id === "string" && known.has(id)))]
      : [];
    const customFeeds = Array.isArray(parsed.customFeeds) ? parsed.customFeeds.filter(isCustomFeed).slice(0, MAX_CUSTOM_FEEDS) : [];
    const ui: UiLang = parsed.ui === "en" || parsed.ui === "nl" ? parsed.ui : "fr";
    return {
      ui,
      theme: THEMES.includes(parsed.theme as ThemeId) ? (parsed.theme as ThemeId) : "void",
      view: VIEWS.includes(parsed.view as ViewId) ? (parsed.view as ViewId) : "journal",
      desk: isDesk(parsed.desk) ? parsed.desk : "une",
      category: typeof parsed.category === "string" ? parsed.category : null,
      query: typeof parsed.query === "string" ? parsed.query.slice(0, 160) : "",
      days: DAYS.includes(parsed.days as (typeof DAYS)[number]) ? (parsed.days as ReaderSettings["days"]) : 7,
      essential: Boolean(parsed.essential),
      languages: languages.length > 0 ? languages : DEFAULT_SETTINGS.languages,
      follows: follows.slice(0, 200),
      read,
      updateEvery: UPDATE_EVERY.includes(parsed.updateEvery as UpdateEvery) ? (parsed.updateEvery as UpdateEvery) : defaultUpdateEvery(),
      disabledFeeds,
      customFeeds,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function isKnownDesk(value: string): value is DeskId {
  return value === "be" || value === "fr" || value === "lu" || value === "eu" || value === "world";
}
