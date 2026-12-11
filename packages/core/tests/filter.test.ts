// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { test } from "node:test";
import assert from "node:assert/strict";
import { FRONT_PAGE_DESK, selectStories, storyMatches } from "../src/filter.ts";

const NOW = Date.parse("2026-12-10T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(NOW - days * DAY).toISOString();

// Formes reprises des types des View (lib/types.ts), réduites aux champs du filtre.

/** PluriView : pas d'acteurs. */
type PluriDesk = "be" | "fr" | "lu" | "eu" | "world";
type PluriLang = "fr" | "nl" | "de" | "en" | "lb";
interface PluriStory {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  desks: PluriDesk[];
  category: string;
  language: PluriLang;
  importance: "important" | "standard";
  verification: "single_source" | "cross_checked";
  sources: { outlet: string; url: string }[];
}
interface PluriSettings {
  desk: "une" | PluriDesk;
  category: string | null;
  query: string;
  days: 3 | 7 | 14;
  essential: boolean;
  languages: PluriLang[];
}

/** CryptoView et GamingView : avec acteurs. */
type CryptoDesk = "marches" | "bitcoin" | "altcoins" | "regulation" | "analyses";
type CryptoLang = "fr" | "en" | "de";
interface CryptoStory extends Omit<PluriStory, "desks" | "language"> {
  desks: CryptoDesk[];
  language: CryptoLang;
  actors: string[];
}
interface CryptoSettings extends Omit<PluriSettings, "desk" | "languages"> {
  desk: "une" | CryptoDesk;
  actor: string | null;
  languages: CryptoLang[];
}

const pluri = (patch: Partial<PluriStory> = {}): PluriStory => ({
  id: "p1",
  title: "Accord budgétaire au Parlement",
  summary: "Les partis trouvent un compromis.",
  publishedAt: ago(1),
  desks: ["be"],
  category: "politique",
  language: "fr",
  importance: "standard",
  verification: "single_source",
  sources: [{ outlet: "Le Soir", url: "https://example.org/a" }],
  ...patch,
});

const pluriSettings = (patch: Partial<PluriSettings> = {}): PluriSettings => ({
  desk: "une",
  category: null,
  query: "",
  days: 3,
  essential: false,
  languages: ["fr", "nl"],
  ...patch,
});

const crypto = (patch: Partial<CryptoStory> = {}): CryptoStory => ({
  ...pluri(),
  id: "c1",
  title: "Le cours remonte",
  summary: "Les marchés reprennent.",
  desks: ["bitcoin"],
  language: "en",
  actors: ["btc", "sec"],
  ...patch,
});

const cryptoSettings = (patch: Partial<CryptoSettings> = {}): CryptoSettings => ({
  ...pluriSettings(),
  desk: "une",
  actor: null,
  languages: ["fr", "en"],
  ...patch,
});

const NAMES: Record<string, string> = { btc: "Bitcoin", sec: "Securities and Exchange Commission" };
const actorName = (id: string) => NAMES[id];
const opts = { now: NOW };

// --- Comportements communs aux trois View ---

test("la rubrique « une » laisse tout passer", () => {
  assert.equal(FRONT_PAGE_DESK, "une");
  assert.equal(storyMatches(pluri(), pluriSettings(), opts), true);
});

test("période : l'article doit être dans les `days` derniers jours", () => {
  assert.equal(storyMatches(pluri({ publishedAt: ago(5) }), pluriSettings({ days: 3 }), opts), false);
  assert.equal(storyMatches(pluri({ publishedAt: ago(5) }), pluriSettings({ days: 7 }), opts), true);
  assert.equal(storyMatches(pluri({ publishedAt: "inconnue" }), pluriSettings(), opts), false);
});

test("rubrique : l'article doit y figurer parmi ses rubriques", () => {
  const story = pluri({ desks: ["be", "eu"] });
  assert.equal(storyMatches(story, pluriSettings({ desk: "eu" }), opts), true);
  assert.equal(storyMatches(story, pluriSettings({ desk: "fr" }), opts), false);
});

test("catégorie : égalité stricte, null pour tout garder", () => {
  assert.equal(storyMatches(pluri(), pluriSettings({ category: "politique" }), opts), true);
  assert.equal(storyMatches(pluri(), pluriSettings({ category: "sport" }), opts), false);
  assert.equal(storyMatches(pluri(), pluriSettings({ category: null }), opts), true);
});

test("langues : la langue de l'article doit être choisie", () => {
  assert.equal(storyMatches(pluri({ language: "de" }), pluriSettings(), opts), false);
  assert.equal(storyMatches(pluri({ language: "nl" }), pluriSettings(), opts), true);
});

test("essentiel : important OU recoupé", () => {
  const s = pluriSettings({ essential: true });
  assert.equal(storyMatches(pluri(), s, opts), false);
  assert.equal(storyMatches(pluri({ importance: "important" }), s, opts), true);
  assert.equal(storyMatches(pluri({ verification: "cross_checked" }), s, opts), true);
});

test("recherche : tous les mots, sans casse, dans titre, résumé et médias", () => {
  const s = (query: string) => pluriSettings({ query });
  assert.equal(storyMatches(pluri(), s("  "), opts), true);
  assert.equal(storyMatches(pluri(), s("ACCORD"), opts), true);
  assert.equal(storyMatches(pluri(), s("compromis parlement"), opts), true);
  assert.equal(storyMatches(pluri(), s("le   soir"), opts), true);
  assert.equal(storyMatches(pluri(), s("accord sport"), opts), false);
});

test("selectStories garde l'ordre et le type d'origine", () => {
  const stories = [pluri({ id: "a" }), pluri({ id: "b", language: "de" }), pluri({ id: "c" })];
  const kept: PluriStory[] = selectStories(stories, pluriSettings(), opts);
  assert.deepEqual(kept.map((story) => story.id), ["a", "c"]);
});

test("`now` vaut Date.now() par défaut", () => {
  const fresh = pluri({ publishedAt: new Date().toISOString() });
  assert.equal(storyMatches(fresh, pluriSettings()), true);
  assert.deepEqual(selectStories([fresh], pluriSettings()), [fresh]);
});

// --- PluriView : sans acteurs ---

test("PluriView : un article sans acteurs n'est jamais rejeté par le filtre acteur absent", () => {
  assert.equal(storyMatches(pluri(), pluriSettings({ query: "accord" }), { now: NOW, actorName }), true);
});

test("un article sans acteurs est rejeté si un acteur est demandé", () => {
  assert.equal(storyMatches(pluri(), { ...pluriSettings(), actor: "btc" }, opts), false);
});

// --- CryptoView et GamingView : avec acteurs ---

test("acteur : l'article doit le citer, null pour tout garder", () => {
  assert.equal(storyMatches(crypto(), cryptoSettings({ actor: "sec" }), opts), true);
  assert.equal(storyMatches(crypto(), cryptoSettings({ actor: "eth" }), opts), false);
  assert.equal(storyMatches(crypto(), cryptoSettings({ actor: null }), opts), true);
});

test("recherche : trouve les acteurs par leur nom via actorName", () => {
  const s = cryptoSettings({ query: "exchange commission" });
  assert.equal(storyMatches(crypto(), s, { now: NOW, actorName }), true);
  assert.equal(storyMatches(crypto(), s, opts), false);
});

test("recherche : l'identifiant sert de nom si l'acteur est inconnu ou sans résolveur", () => {
  const story = crypto({ actors: ["inconnu"] });
  assert.equal(storyMatches(story, cryptoSettings({ query: "inconnu" }), { now: NOW, actorName }), true);
  assert.equal(storyMatches(crypto(), cryptoSettings({ query: "sec" }), opts), true);
});

test("selectStories combine les filtres (rubrique, acteur, recherche)", () => {
  const stories = [
    crypto({ id: "a" }),
    crypto({ id: "b", desks: ["altcoins"] }),
    crypto({ id: "c", actors: ["eth"] }),
    crypto({ id: "d", title: "Autre sujet", summary: "", sources: [] }),
  ];
  const s = cryptoSettings({ desk: "bitcoin", actor: "btc", query: "bitcoin" });
  assert.deepEqual(selectStories(stories, s, { now: NOW, actorName }).map((story) => story.id), ["a", "d"]);
});

test("typage : des réglages copiés avec desk « une » restent acceptés, et le type des articles est gardé", () => {
  const stories: PluriStory[] = [];
  const settings: PluriSettings = { desk: "be", category: "x", query: "", days: 3, essential: false, languages: ["fr"] };
  // Ce cas ne compilait pas : `desk: "une"` faisait déduire la rubrique depuis les réglages.
  const kept: PluriStory[] = selectStories(stories, { ...settings, category: null, desk: FRONT_PAGE_DESK }, { now: NOW });
  assert.deepEqual(kept, []);
});
