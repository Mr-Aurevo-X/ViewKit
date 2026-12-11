/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { clusterItems } from "../src/lib/cluster";
import { parseDate } from "../src/lib/format";
import { EXCERPT_MAX, parseFeed } from "../src/lib/rss";
import { loadSettings } from "../src/lib/settings";
import { cleanText, clip, isGuide, titleAnchors, titleTokens } from "../src/lib/text";
import type { FeedConfig, WireItem } from "../src/lib/types";

const NOW = Date.parse("2026-12-09T12:00:00Z");

const feed: FeedConfig = {
  id: "demo",
  outlet: "Démo",
  url: "https://example.com/rss",
  homepage: "https://example.com",
  desk: "be",
  category: "politique",
  language: "fr",
  kind: "presse",
  weight: 1,
  limit: 10,
};

function item(partial: Partial<WireItem>): WireItem {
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

test("published_without_zone_is_brussels", () => {
  assert.equal(parseDate("2026-12-09T10:00:00"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("2026-07-01T10:00:00"), "2026-07-01T08:00:00.000Z");
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00 CET"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("Wed, 01 Jul 2026 10:00:00 CEST"), "2026-07-01T08:00:00.000Z");
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00 +0000"), "2026-12-09T10:00:00.000Z");
  assert.equal(parseDate("2026-12-09T10:00:00Z"), "2026-12-09T10:00:00.000Z");
  assert.equal(parseDate("pas une date"), null);
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("09 Jul 2026 10:00"), "2026-07-09T08:00:00.000Z");
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00 cet"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00 MET"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("Wed, 01 Jul 2026 10:00:00 MEST"), "2026-07-01T08:00:00.000Z");
});

test("excerpt_is_short_plain_text", () => {
  const long = `<p>${"Le Parlement a voté une réforme importante. ".repeat(60)}</p>`;
  const xml = `<rss><channel>
    <item><title>Un titre</title><link>https://example.com/a</link>
      <pubDate>Wed, 09 Dec 2026 10:00:00 +0100</pubDate>
      <description><![CDATA[${long}]]></description></item>
    <item><title>Un autre titre</title><link>https://example.com/b</link>
      <pubDate>Wed, 09 Dec 2026 10:00:00 +0100</pubDate>
      <content:encoded><![CDATA[<p>TEXTE INTÉGRAL ${"très long ".repeat(300)}</p>]]></content:encoded>
      <description>Le court chapeau de l'article.</description></item>
  </channel></rss>`;
  const [first, second] = parseFeed(xml, feed, NOW);
  assert.equal(EXCERPT_MAX, 280);
  assert.ok(first && first.summary.length <= 280, `longueur ${first?.summary.length}`);
  assert.ok(!first.summary.includes("<"));
  assert.equal(second?.summary, "Le court chapeau de l'article.");
});

test("link_after_description_is_read", () => {
  const xml = `<rss><channel><item><title>Titre</title>
    <description><![CDATA[Chapeau avec <a href="https://pub.example/x">un lien</a>.]]></description>
    <link>https://www.bbc.co.uk/news/articles/abc?at_medium=RSS&amp;at_campaign=rss</link>
    <pubDate>Wed, 09 Dec 2026 15:39:22 GMT</pubDate></item></channel></rss>`;
  const [parsed] = parseFeed(xml, feed, NOW);
  assert.ok(parsed);
  assert.match(parsed.url, /^https:\/\/www\.bbc\.co\.uk\/news\/articles\/abc/);
});

test("namespaced_updated_date_is_read", () => {
  const xml = `<rss xmlns:a10="http://www.w3.org/2005/Atom"><channel><item><link>https://www.consilium.europa.eu/x</link>
    <title>Council agrees its position</title><description>Texte.</description>
    <a10:updated>2026-12-09T17:40:00+01:00</a10:updated></item></channel></rss>`;
  const [parsed] = parseFeed(xml, { ...feed, desk: "eu", language: "en" }, NOW);
  assert.equal(parsed?.publishedAt, "2026-12-09T16:40:00.000Z");
});

test("rss_item_keeps_feed_desk_and_language", () => {
  const xml = `<rss><channel><item><title>La Commission européenne et la Belgique</title>
    <link>https://example.com/eu</link><pubDate>Wed, 09 Dec 2026 10:00:00 +0100</pubDate></item></channel></rss>`;
  const [parsed] = parseFeed(xml, { ...feed, desk: "eu", language: "nl" }, NOW);
  assert.equal(parsed?.desk, "eu");
  assert.equal(parsed?.language, "nl");
});

test("same_domain_is_not_cross_checked", () => {
  const stories = clusterItems([
    item({ url: "https://www.lesoir.be/a", outletId: "lesoir-belgique" }),
    item({ url: "https://www.lesoir.be/b", outletId: "lesoir-politique" }),
  ]);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "single_source");
});

test("same_brand_other_tld_is_not_cross_checked", () => {
  const stories = clusterItems([
    item({ url: "https://www.euractiv.fr/a", outletId: "euractiv-fr", outlet: "Euractiv France" }),
    item({ url: "https://www.euractiv.com/b", outletId: "euractiv", outlet: "Euractiv" }),
  ]);
  assert.equal(stories[0]?.verification, "single_source");
  const plus = clusterItems([item({ url: "https://www.lesoir.be/a" }), item({ url: "https://plus.lesoir.be/b", outletId: "lesoir-plus" })]);
  assert.equal(plus[0]?.verification, "single_source");
  const eu = clusterItems([
    item({ url: "https://www.europarl.europa.eu/a", outletId: "europarl-press", outlet: "Parlement européen", desk: "eu" }),
    item({ url: "https://www.consilium.europa.eu/b", outletId: "consilium", outlet: "Conseil de l'UE", desk: "eu" }),
  ]);
  assert.equal(eu[0]?.verification, "cross_checked");
});

test("national_coverage_keeps_its_desk", () => {
  const [story] = clusterItems([
    item({ url: "https://www.lalibre.be/a", desk: "be", weight: 1 }),
    item({ url: "https://www.lemonde.fr/b", desk: "world", weight: 1.05, outletId: "lemonde-international", outlet: "Le Monde" }),
  ]);
  assert.deepEqual(story?.desks, ["be", "world"]);
});

test("two_domains_cross_check", () => {
  const stories = clusterItems([
    item({ url: "https://www.lesoir.be/a" }),
    item({ url: "https://www.rtbf.be/b", outletId: "rtbf", outlet: "RTBF" }),
  ]);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "cross_checked");
  assert.equal(stories[0]?.sources.length, 2);
});

test("desk_comes_from_feed", () => {
  const [story] = clusterItems([
    item({ desk: "eu", title: "La Commission sanctionne la Belgique pour son déficit", url: "https://commission.europa.eu/x" }),
  ]);
  assert.deepEqual(story?.desks, ["eu"]);
});

test("unrelated_dutch_titles_do_not_merge", () => {
  const stories = clusterItems([
    item({ title: "De minister van Financiën wil een nieuwe taks voor de banken", url: "https://www.standaard.be/a", language: "nl" }),
    item({ title: "Het weer van de week: een koude start van de winter", url: "https://www.vrt.be/b", language: "nl" }),
  ]);
  assert.equal(stories.length, 2);
  assert.ok(!titleTokens("het van een voor met niet der die und mit").length);
});

test("title_anchors_are_names_and_numbers", () => {
  const anchors = titleAnchors("Budget : Bart De Wever et Conner Rousseau trouvent un accord sur 2,5 milliards pour 2027");
  assert.deepEqual([...anchors].sort(), ["2.5", "rousseau", "wever"]);
  assert.deepEqual([...titleAnchors("De Wever en Rousseau bereiken akkoord over 2.5 miljard")].sort(), ["2.5", "rousseau", "wever"]);
  assert.deepEqual([...titleAnchors("VIDEO - Le roi Philippe reçu à Luxembourg")].sort(), ["luxembourg", "philippe"]);
});

test("same_story_in_french_and_dutch_merges", () => {
  const stories = clusterItems([
    item({ title: "Budget : Bart De Wever et Conner Rousseau trouvent un accord sur 2,5 milliards", url: "https://www.lesoir.be/a" }),
    item({
      title: "De Wever en Rousseau bereiken akkoord over 2,5 miljard",
      url: "https://www.standaard.be/b",
      outletId: "standaard",
      outlet: "De Standaard",
      language: "nl",
    }),
  ]);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "cross_checked");
});

test("institutions_and_places_translate", () => {
  assert.deepEqual([...titleAnchors("Le cabinet de la ministre de la Justice Annelies Verlinden perquisitionné")].sort(), ["justice", "verlinden"]);
  assert.deepEqual(
    [...titleAnchors("Huiszoeking op kabinet minister van Justitie Annelies Verlinden: ‘Politie is aantal documenten komen ophalen’")].sort(),
    ["justice", "police", "verlinden"],
  );
  assert.ok(titleAnchors("Brussel krijgt nieuwe tram").has("bruxelles"));
});

test("real_french_dutch_pair_merges", () => {
  const stories = clusterItems([
    item({ title: "Le cabinet de la ministre de la Justice Annelies Verlinden perquisitionné", url: "https://www.lalibre.be/a" }),
    item({
      title: "Huiszoeking op kabinet minister van Justitie Annelies Verlinden: ‘Politie is aantal documenten komen ophalen’",
      url: "https://www.tijd.be/b",
      outletId: "tijd",
      outlet: "De Tijd",
      language: "nl",
    }),
  ]);
  assert.equal(stories.length, 1);
  assert.equal(stories[0]?.verification, "cross_checked");
});

test("places_alone_do_not_merge_across_languages", () => {
  const stories = clusterItems([
    item({ title: "La Belgique et l'Europe face à la crise de l'énergie", url: "https://www.lesoir.be/a" }),
    item({ title: "België en Europa akkoord over asielbeleid", url: "https://www.standaard.be/b", outletId: "standaard", outlet: "De Standaard", language: "nl" }),
  ]);
  assert.equal(stories.length, 2);
});

test("one_shared_name_across_languages_stays_apart", () => {
  const stories = clusterItems([
    item({ title: "Bart De Wever reçu par le roi Philippe au palais", url: "https://www.lesoir.be/a" }),
    item({ title: "De Wever krijgt kritiek van Vooruit over de pensioenen", url: "https://www.standaard.be/b", outletId: "standaard", outlet: "De Standaard", language: "nl" }),
    item({ title: "De Wever op bezoek in 2027 bij Macron", url: "https://www.vrt.be/c", outletId: "vrt", outlet: "VRT", language: "nl" }),
    item({ title: "Bart De Wever veut un budget pour 2027", url: "https://www.rtbf.be/d", outletId: "rtbf", outlet: "RTBF" }),
  ]);
  assert.equal(stories.length, 4);
});

test("guides_are_skipped", () => {
  assert.ok(isGuide("Bon plan : la soluce complète", ""));
  assert.ok(!isGuide("Le budget fédéral est adopté", ""));
});

test("settings_migrate_unknown_desk", () => {
  const settings = loadSettings('{"desk":"gaming","ui":"de","view":"prix","languages":["fr","xx","lb"]}');
  assert.equal(settings.desk, "une");
  assert.equal(settings.ui, "fr");
  assert.equal(settings.view, "journal");
  assert.deepEqual(settings.languages, ["fr", "lb"]);
  assert.equal(loadSettings('{"view":"lois"}').view, "journal");
  assert.ok(!("followLaws" in settings));
  assert.equal(loadSettings('{"ui":"nl","desk":"lu"}').ui, "nl");
  assert.equal(loadSettings('{"ui":"nl","desk":"lu"}').desk, "lu");
});

test("text_cleaning_keeps_comparisons_and_emoji", () => {
  assert.equal(cleanText("Le taux passe de 3 % &lt; 4 % selon la BCE, soit > prévu"), "Le taux passe de 3 % < 4 % selon la BCE, soit > prévu");
  assert.equal(cleanText("&lt;p&gt;Chapeau &lt;b&gt;gras&lt;/b&gt;&lt;/p&gt;"), "Chapeau gras");
  const cut = clip(`${"a".repeat(9)}${"\u{1F600}".repeat(3)}`, 10);
  assert.ok(!/[\uD800-\uDBFF]…$/.test(cut), cut);
});

test("story_date_is_latest_coverage", () => {
  const [story] = clusterItems([
    item({ url: "https://www.lalibre.be/a", weight: 1.2, publishedAt: "2026-12-09T08:00:00.000Z" }),
    item({ url: "https://www.rtbf.be/b", weight: 1, outletId: "rtbf", outlet: "RTBF", publishedAt: "2026-12-09T11:00:00.000Z" }),
  ]);
  assert.equal(story?.publishedAt, "2026-12-09T11:00:00.000Z");
});
