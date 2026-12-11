// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import test from "node:test";
import { matchActors } from "../src/lib/actors";
import { clusterItems } from "../src/lib/cluster";
import { classify } from "../src/lib/desks";
import { parseFeed } from "../src/lib/rss";
import type { FeedConfig, WireItem } from "../src/lib/types";
import { cleanText, decodeEntities, isGuide, titleTokens } from "../src/lib/text";

const feed: FeedConfig = {
  id: "demo",
  outlet: "Démo",
  url: "https://example.com/rss",
  homepage: "https://example.com",
  desk: "marches",
  category: "marches",
  language: "fr",
  kind: "presse",
  weight: 1,
  limit: 10,
};

const now = Date.parse("2026-12-01T12:00:00Z");

test("le parseur RSS garde le titre, l'extrait et écarte une prédiction de prix", () => {
  const xml = `<?xml version="1.0"?>
    <rss version="2.0"><channel>
      <item>
        <title><![CDATA[Bitcoin repasse les 50 000 dollars]]></title>
        <link>https://example.com/btc?utm_source=rss</link>
        <pubDate>Mon, 01 Dec 2026 08:00:00 GMT</pubDate>
        <description><![CDATA[<p>Les ETF &amp; les baleines achètent.</p>]]></description>
      </item>
      <item>
        <title>XRP price prediction: could hit $10</title>
        <link>https://example.com/xrp</link>
        <pubDate>Mon, 01 Dec 2026 08:00:00 GMT</pubDate>
      </item>
      <item>
        <title>Sponsored: the best presale of 2026</title>
        <link>https://example.com/presale</link>
        <pubDate>Mon, 01 Dec 2026 08:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;
  const items = parseFeed(xml, feed, now);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.title, "Bitcoin repasse les 50 000 dollars");
  assert.equal(items[0]?.summary, "Les ETF & les baleines achètent.");
  assert.equal(items[0]?.url, "https://example.com/btc");
});

test("un flux de régulateur ne garde que la crypto, sur sa fenêtre d'âge", () => {
  const xml = `<?xml version="1.0"?>
    <rss version="2.0"><channel>
      <item><title>SEC charges a crypto lender</title><link>https://sec.example/1</link><pubDate>Mon, 10 Nov 2026 08:00:00 GMT</pubDate></item>
      <item><title>SEC charges an accounting firm</title><link>https://sec.example/2</link><pubDate>Mon, 30 Nov 2026 08:00:00 GMT</pubDate></item>
    </channel></rss>`;
  const filtered = { ...feed, desk: "regulation" as const, filter: /\bcrypto\b/i, maxDays: 30 };
  const items = parseFeed(xml, filtered, now);
  assert.deepEqual(items.map((item) => item.url), ["https://sec.example/1"]);
  assert.equal(parseFeed(xml, { ...filtered, maxDays: 14 }, now).length, 0);
});

test("le parseur Atom lit le lien alternate", () => {
  const xml = `<?xml version="1.0"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title>State of the Network: ETF flows</title>
        <link rel="alternate" type="text/html" href="https://example.com/sotn"/>
        <published>2026-12-01T09:00:00Z</published>
        <summary>Note de recherche.</summary>
      </entry>
    </feed>`;
  const items = parseFeed(xml, { ...feed, desk: "analyses", category: "on-chain", kind: "analyse" }, now);
  assert.equal(items[0]?.url, "https://example.com/sotn");
  assert.equal(items[0]?.kind, "analyse");
});

test("les acteurs évitent les mots trop courts", () => {
  assert.deepEqual(matchActors("The second circle of the fed-up community"), []);
  assert.ok(matchActors("SEC approves a new ETF").includes("sec"));
  assert.ok(matchActors("Coinbase lists a token").includes("coinbase"));
  assert.ok(matchActors("BlackRock's IBIT sees inflows").includes("blackrock"));
  assert.ok(matchActors("The Fed holds rates").includes("fed"));
});

function item(over: Partial<WireItem>): WireItem {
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
    ...over,
  };
}

test("deux titres proches deviennent un sujet recoupé", () => {
  const stories = clusterItems([
    item({}),
    item({ id: "b", title: "BlackRock bitcoin ETF sees $1 billion inflow", url: "https://b.example/etf", outletId: "b", outlet: "B" }),
  ]);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "cross_checked");
  assert.ok(stories[0]?.actors.includes("blackrock"));
  assert.ok(stories[0]?.desks.includes("bitcoin"));
});

test("deux sujets différents restent séparés", () => {
  const stories = clusterItems([
    item({}),
    item({ id: "b", title: "Solana validators vote on fee change", url: "https://b.example/sol", outletId: "b" }),
  ]);
  assert.equal(stories.length, 2);
});

test("la régulation garde sa rubrique même quand le titre cite Bitcoin", () => {
  const result = classify("regulation", "regulation", "SEC delays decision on bitcoin ETF");
  assert.equal(result.category, "etats-unis");
  assert.ok(result.desks.includes("regulation"));
  assert.ok(result.desks.includes("bitcoin"));
  assert.ok(result.desks.includes("marches"));
  assert.equal(classify("regulation", "regulation", "ESMA publishes MiCA guidance").category, "europe");
});

test("les analyses ne débordent pas dans les bureaux du journal", () => {
  const result = classify("analyses", "macro", "Bitcoin and ETF flows in a liquidity crunch");
  assert.deepEqual(result.desks, ["analyses"]);
});

test("filtres de bruit et jetons de titre", () => {
  assert.equal(isGuide("Comment acheter du Bitcoin en 2026", ""), true);
  assert.equal(isGuide("Bitcoin price prediction 2026", ""), true);
  assert.equal(isGuide("Bitcoin miners sell as hashprice falls", ""), false);
  assert.ok(titleTokens("The Bitcoin ETF").includes("bitcoin"));
});

test("le lien placé après la description est trouvé (Substack)", () => {
  const xml = `<rss version="2.0"><channel><item><title><![CDATA[Waiting for Bitcoin's Bottom]]></title><description><![CDATA[Report <a href="https://evil.example/x">x</a>]]></description><link>https://ecoinometrics.substack.com/p/bottom</link><pubDate>Mon, 30 Nov 2026 13:30:47 GMT</pubDate><content:encoded><![CDATA[<p><link>https://wrong.example</link></p>]]></content:encoded></item></channel></rss>`;
  const items = parseFeed(xml, { ...feed, desk: "analyses", kind: "analyse" }, now);
  assert.equal(items[0]?.url, "https://ecoinometrics.substack.com/p/bottom");
});

test("une date seulement dans l'attribut datetime est lue (ESMA)", () => {
  const xml = `<rss version="2.0"><channel><item><title>ESMA publishes MiCA crypto guidance</title><link>https://esma.example/mica</link><description>&lt;time datetime="2026-11-30T14:53:09+01:00"&gt;30 November&lt;/time&gt;</description></item></channel></rss>`;
  const items = parseFeed(xml, { ...feed, desk: "regulation" }, now);
  assert.equal(items[0]?.publishedAt, "2026-11-30T13:53:09.000Z");
});

test("une entité numérique hors Unicode ne fait pas planter le décodage", () => {
  assert.equal(decodeEntities("A &#1114112; B"), "A &#1114112; B");
  assert.equal(decodeEntities("A &#x110000; B"), "A &#x110000; B");
  assert.equal(decodeEntities("&#233;t&#xE9;"), "été");
  assert.equal(cleanText("Market update &amp;amp;#1114112;"), "Market update &#1114112;");
});

test("un article piégé n'empêche pas les autres d'être lus", () => {
  const xml = `<rss><channel>
    <item><title>Bitcoin &#1114112; update</title><link>https://example.com/a</link><pubDate>Mon, 01 Dec 2026 08:00:00 GMT</pubDate></item>
    <item><title>Ether repasse les 4 000 dollars</title><link>https://example.com/b</link><pubDate>Mon, 01 Dec 2026 08:00:00 GMT</pubDate></item>
  </channel></rss>`;
  const items = parseFeed(xml, feed, now);
  assert.equal(items.length, 2);
});

test("un flux aux balises jamais fermées se lit en temps linéaire", () => {
  const started = performance.now();
  assert.deepEqual(parseFeed(`<rss>${"<item>".repeat(250_000)}</rss>`, feed, now), []);
  assert.equal(cleanText("<".repeat(1_400_000)).length, 1_400_000);
  assert.ok(performance.now() - started < 2000, "l'analyse doit rester rapide");
});

test("le nettoyage garde le texte et retire balises, CDATA et scripts", () => {
  assert.equal(cleanText("<![CDATA[<p>Les ETF &amp; les <b>baleines</b></p>]]><script>x()</script>"), "Les ETF & les baleines");
  assert.equal(cleanText("2 < 3 sans fermeture"), "2 < 3 sans fermeture");
});

test("un seul média ne peut pas se recouper avec lui-même via ses liens", () => {
  const stories = clusterItems([
    item({ id: "a", url: "https://coindesk.example/etf" }),
    item({ id: "b", title: "BlackRock bitcoin ETF sees $1 billion inflow", url: "https://theblock.example/etf" }),
    item({ id: "c", title: "BlackRock bitcoin ETF logs $1 billion inflow", url: "https://third.example/etf" }),
  ]);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "single_source");
  assert.equal(stories[0]?.importance, "standard");
});
