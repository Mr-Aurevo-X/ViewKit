// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Types des View, copiés de leur `lib/types.ts` (10 décembre 2026), pour vérifier au typage
 * que le cœur permet de les reconstruire. Les noms sont préfixés par la View.
 */

// --- PluriView ---

type PUpdateEvery = "off" | "start" | "6" | "12" | "24";
export type PDeskId = "be" | "fr" | "lu" | "eu" | "world";
export type POutletKind = "presse" | "officielle" | "specialiste";
export type PFeedLanguage = "fr" | "nl" | "de" | "en" | "lb";
export type PUiLang = "fr" | "en" | "nl";
export type PFeedConfig = { id: string; outlet: string; url: string; homepage: string; desk: PDeskId; category: string; language: PFeedLanguage; kind: POutletKind; weight: number; limit: number };
export type PCustomFeed = { id: string; outlet: string; url: string; desk: PDeskId; language: PFeedLanguage };
export type PWireItem = { id: string; title: string; summary: string; url: string; outletId: string; outlet: string; desk: PDeskId; category: string; language: PFeedLanguage; kind: POutletKind; weight: number; publishedAt: string };
export type PStorySource = { outletId: string; outlet: string; url: string; title: string; language: PFeedLanguage; kind: POutletKind; publishedAt: string };
export type PStory = { id: string; title: string; summary: string; summaryOutlet: string; url: string; desks: PDeskId[]; category: string; language: PFeedLanguage; importance: "important" | "standard"; publishedAt: string; sources: PStorySource[]; verification: "single_source" | "cross_checked" };
export type PSourceHealth = { id: string; outlet: string; desk: PDeskId; ok: boolean; status: number | null; error: string | null; items: number; ms: number; lastOk: string | null; newest: string | null; custom: boolean };
export type PWirePayload = { generatedAt: string; fetchedAt: string; stale: boolean; notice: string | null; windowDays: number; stories: PStory[]; health: PSourceHealth[] };
export type PThemeId = "void" | "clair" | "journal";
export type PViewId = "journal" | "bourse" | "suivis" | "glossaire" | "charte" | "reglages";
export type PReaderSettings = {
  ui: PUiLang; theme: PThemeId; view: PViewId; desk: "une" | PDeskId; category: string | null; query: string; days: 3 | 7 | 14; essential: boolean;
  languages: PFeedLanguage[]; follows: { id: string; title: string; sources: number }[]; read: string[]; updateEvery: PUpdateEvery; disabledFeeds: string[]; customFeeds: PCustomFeed[];
};

// --- CryptoView ---

export type CDeskId = "marches" | "bitcoin" | "altcoins" | "regulation" | "analyses";
export type COutletKind = "presse" | "officielle" | "laboratoire" | "specialiste" | "analyse";
export type CFeedLanguage = "fr" | "en" | "de";
export type CStance = "fonds" | "exchange" | "independant" | "donnees" | "institution" | "sceptique";
export type CCustomFeed = { id: string; outlet: string; url: string; desk: CDeskId; language: CFeedLanguage };
export type CUiLang = "fr" | "en";
export type CFeedConfig = {
  id: string; outlet: string; url: string; homepage: string; desk: CDeskId; category: string; language: CFeedLanguage; kind: COutletKind; weight: number; limit: number;
  filter?: RegExp; maxDays?: number; stance?: CStance; custom?: boolean;
};
export type CWireItem = { id: string; title: string; summary: string; url: string; outletId: string; outlet: string; desk: CDeskId; category: string; language: CFeedLanguage; kind: COutletKind; weight: number; publishedAt: string };
export type CStorySource = { outletId: string; outlet: string; url: string; title: string; language: CFeedLanguage; kind: COutletKind; publishedAt: string };
export type CStory = { id: string; title: string; summary: string; summaryOutlet: string; url: string; desks: CDeskId[]; category: string; language: CFeedLanguage; importance: "important" | "standard"; publishedAt: string; actors: string[]; sources: CStorySource[]; verification: "single_source" | "cross_checked" };
export type CSourceHealth = { id: string; outlet: string; desk: CDeskId; ok: boolean; status: number | null; error: string | null; items: number; ms: number };
export type CWirePayload = { generatedAt: string; fetchedAt: string; stale: boolean; notice: string | null; windowDays: number; stories: CStory[]; analyses: CWireItem[]; health: CSourceHealth[] };
export type CThemeId = "void" | "clair" | "journal";
export type CViewId = "journal" | "cours" | "fiches" | "pros" | "semaine" | "acteurs" | "suivis" | "glossaire" | "charte" | "reglages";
export type CReaderSettings = {
  ui: CUiLang; theme: CThemeId; view: CViewId; desk: "une" | CDeskId; category: string | null; actor: string | null; query: string; days: 3 | 7 | 14; essential: boolean;
  languages: CFeedLanguage[]; follows: { id: string; title: string; sources: number }[]; read: string[]; coin: string; watch: string[]; disabledFeeds: string[]; customFeeds: CCustomFeed[];
};

// --- GamingView ---

type GUpdateEvery = "off" | "start" | "6" | "12" | "24";
export type GDeskId = "gaming" | "ia" | "informatique" | "industrie";
export type GOutletKind = "presse" | "officielle" | "laboratoire" | "specialiste";
export type GFeedLanguage = "fr" | "en" | "de";
export type GUiLang = "fr" | "en";
export type GFeedConfig = { id: string; outlet: string; url: string; homepage: string; desk: GDeskId; category: string; language: GFeedLanguage; kind: GOutletKind; weight: number; limit: number };
export type GCustomFeed = { id: string; outlet: string; url: string; desk: GDeskId; language: GFeedLanguage };
export type GWireItem = { id: string; title: string; summary: string; url: string; outletId: string; outlet: string; desk: GDeskId; category: string; language: GFeedLanguage; kind: GOutletKind; weight: number; publishedAt: string };
export type GStorySource = { outletId: string; outlet: string; url: string; title: string; language: GFeedLanguage; kind: GOutletKind; publishedAt: string };
export type GStory = { id: string; title: string; summary: string; summaryOutlet: string; url: string; desks: GDeskId[]; category: string; language: GFeedLanguage; importance: "important" | "standard"; publishedAt: string; actors: string[]; sources: GStorySource[]; verification: "single_source" | "cross_checked" };
export type GSourceHealth = { id: string; outlet: string; desk: GDeskId; ok: boolean; status: number | null; error: string | null; items: number; ms: number; lastOk: string | null; newest: string | null; custom: boolean };
export type GWirePayload = { generatedAt: string; fetchedAt: string; stale: boolean; notice: string | null; windowDays: number; stories: GStory[]; health: GSourceHealth[] };
export type GThemeId = "void" | "clair" | "journal";
export type GViewId = "journal" | "semaine" | "acteurs" | "suivis" | "glossaire" | "prix" | "charte" | "reglages";
export type GReaderSettings = {
  ui: GUiLang; theme: GThemeId; view: GViewId; desk: "une" | GDeskId; category: string | null; actor: string | null; query: string; days: 3 | 7 | 14; essential: boolean;
  languages: GFeedLanguage[]; follows: { id: string; title: string; sources: number }[]; read: string[]; updateEvery: GUpdateEvery; disabledFeeds: string[]; customFeeds: GCustomFeed[];
};
export type { GUpdateEvery, PUpdateEvery };
