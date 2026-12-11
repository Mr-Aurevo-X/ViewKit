// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Compatibilité des types du cœur avec ceux des trois View.
 * L'essentiel est vérifié par `tsc` (npm run typecheck) : une égalité fausse ne compile pas.
 * Chaque View reconstruit ses types à partir du cœur et de ses ajouts, comme elle le fera à la migration.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { clusterItems } from "../src/cluster.ts";
import { selectStories } from "../src/filter.ts";
import { FRONT_PAGE_DESK } from "../src/types.ts";
import type * as Core from "../src/types.ts";
import type * as V from "./fixtures/view-types.ts";

/** Vrai seulement si A et B sont exactement le même type. */
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
/** Égalité champ à champ, insensible à la façon d'écrire les intersections. */
type Same<A, B> = Equal<{ [K in keyof A]: A[K] }, { [K in keyof B]: B[K] }>;
const same = <T extends true>(_check?: T) => true;

// --- PluriView ---

type PVocabulary = { desk: V.PDeskId; language: V.PFeedLanguage; kind: V.POutletKind; ui: V.PUiLang; view: V.PViewId };
type PReaderSettings = Core.ReaderSettings<PVocabulary> & { updateEvery: V.PUpdateEvery };

same<Same<Core.FeedConfig<PVocabulary>, V.PFeedConfig>>();
same<Same<Core.CustomFeed<PVocabulary>, V.PCustomFeed>>();
same<Same<Core.WireItem<PVocabulary>, V.PWireItem>>();
same<Same<Core.StorySource<PVocabulary>, V.PStorySource>>();
same<Same<Omit<Core.Story<PVocabulary>, "actors">, V.PStory>>(); // le cœur ajoute `actors` (vide chez PluriView)
same<Same<Core.SourceHealth<PVocabulary>, V.PSourceHealth>>();
same<Same<Omit<PReaderSettings, "actor">, V.PReaderSettings>>(); // `actor` facultatif, inutilisé chez PluriView
same<Equal<Core.ThemeId, V.PThemeId>>();

// --- CryptoView ---

type CVocabulary = { desk: V.CDeskId; language: V.CFeedLanguage; kind: V.COutletKind; ui: V.CUiLang; view: V.CViewId };
type CFeedConfig = Core.FeedConfig<CVocabulary> & { filter?: RegExp; maxDays?: number; stance?: V.CStance; custom?: boolean };
type CWirePayload = Core.WirePayload<CVocabulary> & { analyses: Core.WireItem<CVocabulary>[] };
type CReaderSettings = Core.ReaderSettings<CVocabulary> & { actor: string | null; coin: string; watch: string[] };

same<Same<CFeedConfig, V.CFeedConfig>>();
same<Same<Core.CustomFeed<CVocabulary>, V.CCustomFeed>>();
same<Same<Core.WireItem<CVocabulary>, V.CWireItem>>();
same<Same<Core.StorySource<CVocabulary>, V.CStorySource>>();
same<Same<Core.Story<CVocabulary>, V.CStory>>();
// Décision du 10 décembre 2026 : lastOk, newest et custom passent dans le cœur, CryptoView les gagne.
same<Same<Omit<Core.SourceHealth<CVocabulary>, "lastOk" | "newest" | "custom">, V.CSourceHealth>>();
same<Same<Omit<CWirePayload, "health">, Omit<V.CWirePayload, "health">>>();
same<Same<CReaderSettings, V.CReaderSettings>>();

// --- GamingView ---

type GVocabulary = { desk: V.GDeskId; language: V.GFeedLanguage; kind: V.GOutletKind; ui: V.GUiLang; view: V.GViewId };
type GReaderSettings = Core.ReaderSettings<GVocabulary> & { actor: string | null; updateEvery: V.GUpdateEvery };

same<Same<Core.FeedConfig<GVocabulary>, V.GFeedConfig>>();
same<Same<Core.CustomFeed<GVocabulary>, V.GCustomFeed>>();
same<Same<Core.WireItem<GVocabulary>, V.GWireItem>>();
same<Same<Core.StorySource<GVocabulary>, V.GStorySource>>();
same<Same<Core.Story<GVocabulary>, V.GStory>>();
same<Same<Core.SourceHealth<GVocabulary>, V.GSourceHealth>>();
same<Same<Core.WirePayload<GVocabulary>, V.GWirePayload>>();
same<Same<GReaderSettings, V.GReaderSettings>>();

// --- Les fonctions du cœur acceptent et rendent ces types ---

test("clusterItems et selectStories s'enchaînent avec les types d'une View", () => {
  const items: Core.WireItem<CVocabulary>[] = [
    { id: "a", title: "BlackRock bitcoin ETF records inflow", summary: "", url: "https://a.example/1", outletId: "a", outlet: "A", desk: "bitcoin", category: "etf", language: "en", kind: "presse", weight: 1, publishedAt: new Date().toISOString() },
  ];
  const stories: Core.Story<CVocabulary>[] = clusterItems(items);
  const settings: CReaderSettings = {
    ui: "fr", theme: "void", view: "journal", desk: FRONT_PAGE_DESK, category: null, actor: null, query: "", days: 3, essential: false,
    languages: ["en"], follows: [], read: [], coin: "bitcoin", watch: [], disabledFeeds: [], customFeeds: [],
  };
  const kept: Core.Story<CVocabulary>[] = selectStories(stories, settings);
  assert.equal(kept.length, 1);
  assert.deepEqual(kept[0]?.desks, ["bitcoin"]);
});

test("les égalités de types sont vérifiées par tsc", () => {
  assert.equal(same(), true);
});
