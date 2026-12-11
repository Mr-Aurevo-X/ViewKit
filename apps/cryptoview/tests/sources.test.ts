// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import test from "node:test";
import { en, fr } from "../src/i18n/messages";
import { FEEDS, activeFeeds, customFeedUrl, feedsKey } from "../src/lib/feeds";
import { loadSettings } from "../src/lib/settings";
import type { CustomFeed } from "../src/lib/types";

const mine: CustomFeed = { id: "custom-1a2b3c4d", outlet: "Mon blog", url: "https://example.org/feed.xml", desk: "bitcoin", language: "fr" };

test("adresse d'une source ajoutée : HTTPS et domaine public seulement", () => {
  assert.equal(customFeedUrl(" https://example.org/feed.xml#top "), "https://example.org/feed.xml");
  for (const bad of [
    "http://example.org/feed",
    "https://localhost/feed",
    "https://box.local/feed",
    "https://app.localhost/feed",
    "https://192.168.1.10/feed",
    "https://[::1]/feed",
    "https://example.org:8443/feed",
    "https://user:pw@example.org/feed",
    "https://intranet/feed",
    "file:///C:/feed.xml",
    "pas une adresse",
  ]) {
    assert.equal(customFeedUrl(bad), null, bad);
  }
});

test("réglages : sources coupées et ajoutées relues avec prudence", () => {
  const raw = JSON.stringify({
    disabledFeeds: ["coindesk", 42, "../../etc"],
    customFeeds: [mine, { ...mine, id: "custom-ffff", url: "http://example.org/x" }, { ...mine, id: "evil", url: "https://example.org/y" }],
  });
  const settings = loadSettings(raw);
  assert.deepEqual(settings.disabledFeeds, ["coindesk"]);
  assert.deepEqual(settings.customFeeds, [mine]);
  assert.deepEqual(loadSettings(null).customFeeds, []);
});

test("sources lues : coupées retirées, ajoutées en plus, sans doublon", () => {
  const feeds = activeFeeds(["coindesk"], [mine, { ...mine, id: "custom-dup", url: FEEDS[1]!.url }]);
  assert.ok(!feeds.some((feed) => feed.id === "coindesk"));
  assert.ok(feeds.some((feed) => feed.id === mine.id && feed.custom && feed.desk === "bitcoin"));
  assert.ok(!feeds.some((feed) => feed.id === "custom-dup"));
  assert.notEqual(feedsKey(feeds), feedsKey(FEEDS));
  assert.equal(feedsKey(activeFeeds([], [])), feedsKey(FEEDS));
});

test("Pros : chaque source dit d'où elle parle, et les points de vue sont variés", () => {
  const analyses = FEEDS.filter((feed) => feed.desk === "analyses");
  assert.ok(analyses.every((feed) => feed.stance), "point de vue manquant");
  const stances = new Set(analyses.map((feed) => feed.stance));
  for (const stance of ["sceptique", "institution", "independant", "fonds"] as const) assert.ok(stances.has(stance), stance);
});

test("régulation : l'AMF est suivie", () => {
  assert.ok(FEEDS.some((feed) => feed.id === "amf" && feed.desk === "regulation" && feed.language === "fr" && feed.filter));
});

test("fiches : chaque repère a sa règle écrite, en français et en anglais", () => {
  const points = Object.keys(fr).filter((key) => /^pt[A-Z]/.test(key));
  assert.ok(points.length >= 10);
  for (const key of points) {
    const rule = `rl${key.slice(2)}`;
    assert.ok(rule in fr && rule in en, rule);
  }
});
