// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { test } from "node:test";
import assert from "node:assert/strict";
import { CLUSTER_WINDOW_MS, MAX_ITEMS_PER_STORY, clusterItems, independentSources } from "../src/cluster.ts";
import type { ClusterItem, ClusterOptions } from "../src/cluster.ts";
import { PLURI_ANCHOR_ALIASES, PLURI_EXTRA_STOP_WORDS } from "./fixtures/view-text.ts";

// --- Options de chaque View ---

type PluriDesk = "be" | "fr" | "lu" | "eu" | "world";
const PLURI: ClusterOptions<PluriDesk> = {
  extraStopWords: PLURI_EXTRA_STOP_WORDS,
  anchorAliases: PLURI_ANCHOR_ALIASES,
  crossLanguage: true,
  trailingDesks: ["world"],
};

/** Acteurs et classement réduits, sur le modèle de lib/actors.ts et lib/desks.ts de CryptoView et GamingView. */
const ACTORS: [string, RegExp][] = [
  ["blackrock", /\bblackrock\b/i],
  ["nvidia", /\bnvidia\b/i],
  ["amd", /\bamd\b/i],
  ["sec", /\bSEC\b/],
];
const matchActors = (text: string) => ACTORS.filter(([, pattern]) => pattern.test(text)).map(([id]) => id);

type CryptoDesk = "marches" | "bitcoin" | "altcoins" | "regulation" | "analyses";
const CRYPTO: ClusterOptions<CryptoDesk> = {
  matchActors,
  classify: (item) => {
    const desks = new Set<CryptoDesk>([item.desk]);
    if (item.desk !== "analyses" && /\bbitcoin\b/i.test(`${item.title} ${item.summary}`)) desks.add("bitcoin");
    return { category: item.desk === "regulation" ? "etats-unis" : item.category, desks: [...desks] };
  },
};

type GamingDesk = "gaming" | "ia" | "informatique" | "industrie";
const GAMING: ClusterOptions<GamingDesk> = {
  matchActors,
  classify: (item) => ({ category: item.category, desks: /\brtx\b/i.test(item.title) && item.desk === "gaming" ? [item.desk, "industrie"] : [item.desk] }),
};

// --- Articles ---

function pluri(partial: Partial<ClusterItem<PluriDesk>> = {}): ClusterItem<PluriDesk> {
  return {
    id: partial.url ?? "x",
    title: "Le gouvernement fédéral adopte le budget 2027 après de longues négociations",
    summary: "",
    url: "https://www.lesoir.be/a",
    outletId: "lesoir",
    outlet: "Le Soir",
    desk: "be",
    category: "politique",
    language: "fr",
    kind: "presse",
    weight: 1,
    publishedAt: "2026-12-09T10:00:00.000Z",
    ...partial,
  };
}

function crypto(partial: Partial<ClusterItem<CryptoDesk>> = {}): ClusterItem<CryptoDesk> {
  return {
    id: "a",
    title: "BlackRock bitcoin ETF records $1 billion inflow",
    summary: "",
    url: "https://a.example/etf",
    outletId: "a",
    outlet: "A",
    desk: "marches",
    category: "marches",
    language: "en",
    kind: "presse",
    weight: 1,
    publishedAt: "2026-12-01T08:00:00Z",
    ...partial,
  };
}

function gaming(partial: Partial<ClusterItem<GamingDesk>> = {}): ClusterItem<GamingDesk> {
  return {
    id: "a",
    title: "NVIDIA launches the RTX 5090 for desktops",
    summary: "The company detailed the card.",
    url: "https://verge.example/rtx",
    outletId: "verge",
    outlet: "The Verge",
    desk: "industrie",
    category: "graphismes",
    language: "en",
    kind: "presse",
    weight: 1,
    publishedAt: "2026-12-01T08:00:00Z",
    ...partial,
  };
}

// --- PluriView (tests/reader.test.ts) ---

test("PluriView : même domaine, pas de recoupement", () => {
  const stories = clusterItems([pluri({ url: "https://www.lesoir.be/a", outletId: "lesoir-belgique" }), pluri({ url: "https://www.lesoir.be/b", outletId: "lesoir-politique" })], PLURI);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "single_source");
});

test("PluriView : même marque sur un autre domaine, pas de recoupement", () => {
  const euractiv = clusterItems([
    pluri({ url: "https://www.euractiv.fr/a", outletId: "euractiv-fr", outlet: "Euractiv France" }),
    pluri({ url: "https://www.euractiv.com/b", outletId: "euractiv", outlet: "Euractiv" }),
  ], PLURI);
  assert.equal(euractiv[0]?.verification, "single_source");
  const plus = clusterItems([pluri({ url: "https://www.lesoir.be/a" }), pluri({ url: "https://plus.lesoir.be/b", outletId: "lesoir-plus" })], PLURI);
  assert.equal(plus[0]?.verification, "single_source");
  const eu = clusterItems([
    pluri({ url: "https://www.europarl.europa.eu/a", outletId: "europarl-press", outlet: "Parlement européen", desk: "eu" }),
    pluri({ url: "https://www.consilium.europa.eu/b", outletId: "consilium", outlet: "Conseil de l'UE", desk: "eu" }),
  ], PLURI);
  assert.equal(eu[0]?.verification, "cross_checked");
});

test("PluriView : la couverture nationale garde sa rubrique, `world` en dernier", () => {
  const [story] = clusterItems([
    pluri({ url: "https://www.lalibre.be/a", desk: "be", weight: 1 }),
    pluri({ url: "https://www.lemonde.fr/b", desk: "world", weight: 1.05, outletId: "lemonde-international", outlet: "Le Monde" }),
  ], PLURI);
  assert.deepEqual(story?.desks, ["be", "world"]);
  const [noTrailing] = clusterItems([
    pluri({ url: "https://www.lalibre.be/a", desk: "be", weight: 1 }),
    pluri({ url: "https://www.lemonde.fr/b", desk: "world", weight: 1.05, outletId: "lemonde-international", outlet: "Le Monde" }),
  ]);
  assert.deepEqual(noTrailing?.desks, ["world", "be"]);
});

test("PluriView : deux domaines se recoupent ; la rubrique vient du flux", () => {
  const stories = clusterItems([pluri({ url: "https://www.lesoir.be/a" }), pluri({ url: "https://www.rtbf.be/b", outletId: "rtbf", outlet: "RTBF" })], PLURI);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "cross_checked");
  assert.equal(stories[0]?.sources.length, 2);
  assert.deepEqual(stories[0]?.actors, []);
  const [eu] = clusterItems([pluri({ desk: "eu", title: "La Commission sanctionne la Belgique pour son déficit", url: "https://commission.europa.eu/x" })], PLURI);
  assert.deepEqual(eu?.desks, ["eu"]);
  assert.equal(eu?.category, "politique");
});

test("PluriView : des titres néerlandais sans rapport ne fusionnent pas", () => {
  const stories = clusterItems([
    pluri({ title: "De minister van Financiën wil een nieuwe taks voor de banken", url: "https://www.standaard.be/a", language: "nl" }),
    pluri({ title: "Het weer van de week: een koude start van de winter", url: "https://www.vrt.be/b", language: "nl" }),
  ], PLURI);
  assert.equal(stories.length, 2);
});

test("PluriView : le même sujet en français et en néerlandais fusionne", () => {
  const budget = clusterItems([
    pluri({ title: "Budget : Bart De Wever et Conner Rousseau trouvent un accord sur 2,5 milliards", url: "https://www.lesoir.be/a" }),
    pluri({ title: "De Wever en Rousseau bereiken akkoord over 2,5 miljard", url: "https://www.standaard.be/b", outletId: "standaard", outlet: "De Standaard", language: "nl" }),
  ], PLURI);
  assert.equal(budget.length, 1);
  assert.equal(budget[0]?.verification, "cross_checked");
  const justice = clusterItems([
    pluri({ title: "Le cabinet de la ministre de la Justice Annelies Verlinden perquisitionné", url: "https://www.lalibre.be/a" }),
    pluri({
      title: "Huiszoeking op kabinet minister van Justitie Annelies Verlinden: ‘Politie is aantal documenten komen ophalen’",
      url: "https://www.tijd.be/b",
      outletId: "tijd",
      outlet: "De Tijd",
      language: "nl",
    }),
  ], PLURI);
  assert.equal(justice.length, 1);
  assert.equal(justice[0]?.verification, "cross_checked");
});

test("PluriView : sans `crossLanguage`, les deux langues restent séparées", () => {
  const stories = clusterItems([
    pluri({ title: "Budget : Bart De Wever et Conner Rousseau trouvent un accord sur 2,5 milliards", url: "https://www.lesoir.be/a" }),
    pluri({ title: "De Wever en Rousseau bereiken akkoord over 2,5 miljard", url: "https://www.standaard.be/b", outletId: "standaard", outlet: "De Standaard", language: "nl" }),
  ], { ...PLURI, crossLanguage: false });
  assert.equal(stories.length, 2);
});

test("PluriView : des lieux seuls, ou un seul nom commun, ne suffisent pas entre deux langues", () => {
  const places = clusterItems([
    pluri({ title: "La Belgique et l'Europe face à la crise de l'énergie", url: "https://www.lesoir.be/a" }),
    pluri({ title: "België en Europa akkoord over asielbeleid", url: "https://www.standaard.be/b", outletId: "standaard", outlet: "De Standaard", language: "nl" }),
  ], PLURI);
  assert.equal(places.length, 2);
  const names = clusterItems([
    pluri({ title: "Bart De Wever reçu par le roi Philippe au palais", url: "https://www.lesoir.be/a" }),
    pluri({ title: "De Wever krijgt kritiek van Vooruit over de pensioenen", url: "https://www.standaard.be/b", outletId: "standaard", outlet: "De Standaard", language: "nl" }),
    pluri({ title: "De Wever op bezoek in 2027 bij Macron", url: "https://www.vrt.be/c", outletId: "vrt", outlet: "VRT", language: "nl" }),
    pluri({ title: "Bart De Wever veut un budget pour 2027", url: "https://www.rtbf.be/d", outletId: "rtbf", outlet: "RTBF" }),
  ], PLURI);
  assert.equal(names.length, 4);
});

test("la date du sujet est celle de la couverture la plus récente (toutes les View)", () => {
  const [story] = clusterItems([
    pluri({ url: "https://www.lalibre.be/a", weight: 1.2, publishedAt: "2026-12-09T08:00:00.000Z" }),
    pluri({ url: "https://www.rtbf.be/b", weight: 1, outletId: "rtbf", outlet: "RTBF", publishedAt: "2026-12-09T11:00:00.000Z" }),
  ], PLURI);
  assert.equal(story?.publishedAt, "2026-12-09T11:00:00.000Z");
  assert.equal(story?.url, "https://www.lalibre.be/a");
  const [cryptoStory] = clusterItems([
    crypto({ weight: 2, publishedAt: "2026-12-01T08:00:00Z" }),
    crypto({ id: "b", title: "BlackRock bitcoin ETF sees $1 billion inflow", url: "https://b.example/etf", outletId: "b", outlet: "B", publishedAt: "2026-12-01T12:00:00Z" }),
  ], CRYPTO);
  assert.equal(cryptoStory?.publishedAt, "2026-12-01T12:00:00.000Z");
});

// --- CryptoView (tests/reader.test.ts) ---

test("CryptoView : deux titres proches deviennent un sujet recoupé, avec acteurs et rubriques", () => {
  const stories = clusterItems([
    crypto(),
    crypto({ id: "b", title: "BlackRock bitcoin ETF sees $1 billion inflow", url: "https://b.example/etf", outletId: "b", outlet: "B" }),
  ], CRYPTO);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "cross_checked");
  assert.ok(stories[0]?.actors.includes("blackrock"));
  assert.ok(stories[0]?.desks.includes("bitcoin"));
  assert.ok(stories[0]?.desks.includes("marches"));
});

test("CryptoView : deux sujets différents restent séparés", () => {
  const stories = clusterItems([crypto(), crypto({ id: "b", title: "Solana validators vote on fee change", url: "https://b.example/sol", outletId: "b" })], CRYPTO);
  assert.equal(stories.length, 2);
});

test("CryptoView : la catégorie vient de classify sur l'article principal", () => {
  const [story] = clusterItems([crypto({ desk: "regulation", category: "regulation", title: "SEC delays decision on bitcoin ETF" })], CRYPTO);
  assert.equal(story?.category, "etats-unis");
  assert.deepEqual(story?.desks, ["regulation", "bitcoin"]);
  assert.deepEqual(story?.actors, ["sec"]);
});

test("un seul média ne se recoupe pas avec lui-même via ses liens (CryptoView, désormais partout)", () => {
  const items = [
    crypto({ id: "a", url: "https://coindesk.example/etf" }),
    crypto({ id: "b", title: "BlackRock bitcoin ETF sees $1 billion inflow", url: "https://theblock.example/etf" }),
    crypto({ id: "c", title: "BlackRock bitcoin ETF logs $1 billion inflow", url: "https://third.example/etf" }),
  ];
  for (const options of [CRYPTO, GAMING as ClusterOptions<string>, {}]) {
    const stories = clusterItems(items, options as ClusterOptions<CryptoDesk>);
    assert.equal(stories.length, 1);
    assert.equal(stories[0]?.verification, "single_source");
    assert.equal(stories[0]?.importance, "standard");
  }
});

// --- GamingView (tests/reader.test.ts) ---

test("GamingView : deux titres proches deviennent un sujet recoupé", () => {
  const stories = clusterItems([
    gaming(),
    gaming({ id: "b", title: "NVIDIA launches RTX 5090", url: "https://toms.example/rtx", outletId: "toms", outlet: "Tom's Hardware", publishedAt: "2026-12-01T09:00:00Z" }),
  ], GAMING);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "cross_checked");
  assert.equal(stories[0]?.importance, "standard");
  assert.equal(stories[0]?.sources.length, 2);
  assert.ok(stories[0]?.actors.includes("nvidia"));
});

test("GamingView : un produit différent ne fusionne pas deux annonces", () => {
  const base = gaming({ title: "AMD details Ryzen 9950", summary: "", url: "https://a.example/9950", outletId: "a", outlet: "A", category: "processeurs" });
  const other = { ...base, id: "b", title: "AMD details Ryzen 9900", url: "https://b.example/9900", outletId: "b" };
  assert.equal(clusterItems([base, other], GAMING).length, 2);
});

// --- Règles de fusion de repli ---

test("repli avec acteurs : même produit, même acteur et un mot commun suffisent", () => {
  const items = [
    gaming({ title: "NVIDIA RTX 5090 benchmarks", url: "https://a.example/1", outletId: "a", outlet: "A" }),
    gaming({ title: "Nvidia RTX 5090 shortages continue in stores", url: "https://b.example/2", outletId: "b", outlet: "B" }),
  ];
  assert.equal(clusterItems(items, GAMING).length, 1);
  // Sans matchActors, il faut deux mots communs : « nvidia » et « rtx » suffisent ici.
  assert.equal(clusterItems(items).length, 1);
  const oneWord = [
    gaming({ title: "AMD RX 9070 review", url: "https://a.example/1", outletId: "a", outlet: "A" }),
    gaming({ title: "Stock of AMD RX 9070 dries up", url: "https://b.example/2", outletId: "b", outlet: "B" }),
  ];
  assert.equal(clusterItems(oneWord, GAMING).length, 1);
  assert.equal(clusterItems(oneWord.map((item) => ({ ...item, title: item.title.replace(/AMD /, "") }))).length, 2);
});

// --- Mécanique commune ---

test("dédoublonnage par URL et limite de 8 articles par sujet", () => {
  const same = Array.from({ length: 12 }, (_, index) => pluri({ url: `https://media${index}.example/a`, outletId: `m${index}`, outlet: `M${index}` }));
  const stories = clusterItems([...same, pluri({ url: "https://media0.example/a", title: "Doublon ignoré" })], PLURI);
  assert.equal(MAX_ITEMS_PER_STORY, 8);
  assert.deepEqual(stories.map((story) => story.sources.length).sort(), [4, 8]);
  assert.ok(stories.every((story) => story.title !== "Doublon ignoré"));
});

test("fenêtre de 72 heures", () => {
  const first = pluri({ publishedAt: "2026-12-09T10:00:00.000Z" });
  const inside = pluri({ url: "https://www.rtbf.be/b", outletId: "rtbf", outlet: "RTBF", publishedAt: new Date(Date.parse(first.publishedAt) - CLUSTER_WINDOW_MS).toISOString() });
  const outside = { ...inside, publishedAt: new Date(Date.parse(first.publishedAt) - CLUSTER_WINDOW_MS - 1).toISOString() };
  assert.equal(clusterItems([first, inside], PLURI).length, 1);
  assert.equal(clusterItems([first, outside], PLURI).length, 2);
});

test("importance : trois sources, ou deux dont une officielle ; tri importants d'abord", () => {
  const three = [0, 1, 2].map((index) => crypto({ id: `t${index}`, url: `https://s${index}.example/a`, outlet: `S${index}`, publishedAt: "2026-12-01T06:00:00Z" }));
  const official = [
    crypto({ title: "Solana validators vote on fee change", url: "https://a.example/sol", outlet: "A", publishedAt: "2026-12-01T09:00:00Z" }),
    crypto({ title: "Solana validators vote on fee change today", url: "https://lab.example/sol", outlet: "Lab", kind: "laboratoire", publishedAt: "2026-12-01T09:00:00Z" }),
  ];
  const lone = crypto({ title: "Tether mints new stablecoins", url: "https://z.example/t", outlet: "Z", publishedAt: "2026-12-01T10:00:00Z" });
  const stories = clusterItems([...three, ...official, lone], CRYPTO);
  assert.deepEqual(stories.map((story) => story.importance), ["important", "important", "standard"]);
  assert.equal(stories[0]?.publishedAt, "2026-12-01T09:00:00.000Z");
  assert.equal(clusterItems(official, { ...CRYPTO, officialKinds: ["officielle"] })[0]?.importance, "standard");
});

test("article principal, résumé, identifiant et source", () => {
  const [story] = clusterItems([
    pluri({ url: "https://www.lalibre.be/a", weight: 1, summary: "court", publishedAt: "2026-12-09T08:00:00.000Z" }),
    pluri({ url: "https://www.rtbf.be/b", outletId: "rtbf", outlet: "RTBF", weight: 1.5, title: "Le fédéral adopte le budget 2027 après de longues négociations", summary: "", publishedAt: "2026-12-09T09:00:00.000Z" }),
    pluri({ url: "https://www.vrt.be/c", outletId: "vrt", outlet: "VRT", weight: 1.2, summary: "Un résumé assez long pour être retenu comme chapeau du sujet.", publishedAt: "2026-12-09T10:00:00.000Z" }),
  ], PLURI);
  assert.equal(story?.url, "https://www.rtbf.be/b");
  assert.equal(story?.title, "Le fédéral adopte le budget 2027 après de longues négociations");
  assert.equal(story?.summaryOutlet, "VRT");
  assert.equal(story?.id.length, 8);
  assert.deepEqual(story?.sources.map((source) => source.outlet), ["RTBF", "VRT", "Le Soir"]);
  assert.deepEqual(Object.keys(story?.sources[0] ?? {}).sort(), ["kind", "language", "outlet", "outletId", "publishedAt", "title", "url"]);
});

test("une date illisible ne fait pas planter le regroupement", () => {
  const [story] = clusterItems([pluri({ publishedAt: "inconnue" })], PLURI);
  assert.equal(story?.publishedAt, "inconnue");
});

test("independentSources : minimum entre médias (sans casse) et marques", () => {
  assert.equal(independentSources([]), 0);
  assert.equal(independentSources([{ outlet: "A", url: "https://a.example/1" }, { outlet: " a ", url: "https://b.example/2" }]), 1);
  assert.equal(independentSources([{ outlet: "Euractiv", url: "https://euractiv.com/1" }, { outlet: "Euractiv France", url: "https://euractiv.fr/2" }]), 1);
  assert.equal(independentSources([{ outlet: "A", url: "https://a.example/1" }, { outlet: "B", url: "https://b.example/2" }]), 2);
});
