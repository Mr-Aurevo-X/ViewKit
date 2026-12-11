/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { matchActors } from "../src/lib/actors";
import { clusterItems } from "../src/lib/cluster";
import { classify } from "../src/lib/desks";
import { parseFeed } from "../src/lib/rss";
import type { FeedConfig, WireItem } from "../src/lib/types";
import { isGuide, productTokens, titleTokens } from "../src/lib/text";

const feed: FeedConfig = {
  id: "demo",
  outlet: "Démo",
  url: "https://example.com/rss",
  homepage: "https://example.com",
  desk: "industrie",
  category: "graphismes",
  language: "fr",
  kind: "presse",
  weight: 1,
  limit: 10,
};

const now = Date.parse("2026-12-01T12:00:00Z");

test("le parseur RSS garde le titre, l'extrait et ignore un guide", () => {
  const xml = `<?xml version="1.0"?>
    <rss version="2.0"><channel>
      <item>
        <title><![CDATA[NVIDIA lance la RTX 5090]]></title>
        <link>https://example.com/rtx?utm_source=rss</link>
        <pubDate>Mon, 01 Dec 2026 08:00:00 GMT</pubDate>
        <description><![CDATA[<p>Carte annoncée &amp; détaillée.</p>]]></description>
      </item>
      <item>
        <title>Où trouver le coffre</title>
        <category>Astuce</category>
        <link>https://example.com/guide</link>
        <pubDate>Mon, 01 Dec 2026 08:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;
  const items = parseFeed(xml, feed, now);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.title, "NVIDIA lance la RTX 5090");
  assert.equal(items[0]?.summary, "Carte annoncée & détaillée.");
  assert.equal(items[0]?.url, "https://example.com/rtx");
});

test("le parseur Atom lit le lien alternate", () => {
  const xml = `<?xml version="1.0"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title>DeepMind publie un modèle</title>
        <link rel="alternate" type="text/html" href="https://example.com/modele"/>
        <published>2026-12-01T09:00:00Z</published>
        <summary>Note de recherche.</summary>
      </entry>
    </feed>`;
  const items = parseFeed(xml, { ...feed, desk: "ia", category: "recherche" }, now);
  assert.equal(items[0]?.url, "https://example.com/modele");
  assert.equal(items[0]?.summary, "Note de recherche.");
});

test("les acteurs évitent les mots trop courts", () => {
  assert.deepEqual(matchActors("The metadata alarm will switch to each area"), []);
  assert.ok(matchActors("Meta announces Llama").includes("meta"));
  assert.ok(matchActors("EA Sports FC update").includes("ea"));
  assert.ok(matchActors("ARM Cortex X").includes("arm"));
  assert.equal(matchActors("a farmer lost an arm").includes("arm"), false);
});

test("deux titres proches deviennent un sujet recoupé", () => {
  const first: WireItem = {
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
  };
  const second: WireItem = {
    ...first,
    id: "b",
    title: "NVIDIA launches RTX 5090",
    url: "https://toms.example/rtx",
    outletId: "toms",
    outlet: "Tom's Hardware",
    publishedAt: "2026-12-01T09:00:00Z",
  };
  const stories = clusterItems([first, second]);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "cross_checked");
  assert.equal(stories[0]?.importance, "standard");
  assert.equal(stories[0]?.sources.length, 2);
  assert.ok(stories[0]?.actors.includes("nvidia"));
});

test("un produit différent ne fusionne pas deux annonces", () => {
  const base: WireItem = {
    id: "a",
    title: "AMD details Ryzen 9950",
    summary: "",
    url: "https://a.example/9950",
    outletId: "a",
    outlet: "A",
    desk: "industrie",
    category: "processeurs",
    language: "en",
    kind: "presse",
    weight: 1,
    publishedAt: "2026-12-01T08:00:00Z",
  };
  const other: WireItem = {
    ...base,
    id: "b",
    title: "AMD details Ryzen 9900",
    url: "https://b.example/9900",
    outletId: "b",
  };
  const stories = clusterItems([base, other]);
  assert.equal(stories.length, 2);
});

test("les jetons produit collent le nombre", () => {
  assert.ok(productTokens("RTX 5090").includes("rtx5090"));
  assert.ok(titleTokens("The NVIDIA card").includes("nvidia"));
  assert.equal(isGuide("Où trouver le coffre", "Astuce"), true);
});

test("une carte citée dans un jeu ajoute le bureau industrie", () => {
  const result = classify("gaming", "jeux", "Le patch ajoute le support RTX 5090");
  assert.ok(result.desks.includes("gaming"));
  assert.ok(result.desks.includes("industrie"));
});

test("un flux mal formé ne fige pas le parseur", () => {
  const now = Date.parse("2026-10-10T12:00:00Z");
  const broken = "<rss><channel>" + "<item>".repeat(200_000) + "</channel></rss>";
  const started = performance.now();
  assert.deepEqual(parseFeed(broken, feed, now), []);
  assert.ok(performance.now() - started < 1000);
});

test("le parseur lit plusieurs articles à la suite, majuscules comprises", () => {
  const now = Date.parse("2026-10-10T12:00:00Z");
  const item = (n: number) =>
    `<ITEM><title>Annonce ${n}</title><link>https://example.com/a${n}</link><pubDate>Fri, 09 Oct 2026 10:00:00 GMT</pubDate></ITEM>`;
  const items = parseFeed(`<rss><channel>${item(1)}${item(2)}${item(3)}</channel></rss>`, { ...feed, limit: 10 }, now);
  assert.deepEqual(items.map((entry) => entry.title), ["Annonce 1", "Annonce 2", "Annonce 3"]);
});
