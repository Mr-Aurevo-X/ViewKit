/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import type { FeedResponse } from "../src/lib/desktop";
import type { FeedConfig, WirePayload } from "../src/lib/types";
import { loadWireWith, pullAll, type WireDeps } from "../src/lib/wire";

const NOW = Date.parse("2026-12-09T12:00:00Z");

const feeds: FeedConfig[] = [
  { id: "bad", outlet: "Mauvais", url: "https://bad.example/rss", homepage: "https://bad.example", desk: "be", category: "politique", language: "fr", kind: "presse", weight: 1, limit: 10 },
  { id: "good", outlet: "Bon", url: "https://good.example/rss", homepage: "https://good.example", desk: "fr", category: "politique", language: "fr", kind: "presse", weight: 1, limit: 10 },
];

const RSS = `<rss><channel><item><title>Le Sénat adopte la loi de finances</title><link>https://good.example/a</link>
  <pubDate>Wed, 09 Dec 2026 10:00:00 +0100</pubDate><description>Chapeau.</description></item></channel></rss>`;

function deps(partial: Partial<WireDeps>): WireDeps {
  return {
    feeds,
    desktop: true,
    now: () => NOW,
    fetchFeeds: async () => [],
    readDisk: async () => null,
    writeDisk: async () => undefined,
    ...partial,
  };
}

test("pull_isolates_bad_feed", async () => {
  const fetchFeeds = async (): Promise<FeedResponse[]> => [
    { url: "https://bad.example/rss", status: 200, body: "<html><body>Erreur</body></html>", error: null, ms: 10 },
    { url: "https://good.example/rss", status: 200, body: RSS, error: null, ms: 12 },
  ];
  const results = await pullAll(deps({ fetchFeeds }), NOW);
  const bad = results.find((result) => result.health.id === "bad");
  const good = results.find((result) => result.health.id === "good");
  assert.equal(bad?.health.ok, false);
  assert.equal(bad?.health.error, "Réponse inattendue");
  assert.equal(good?.health.ok, true);
  assert.equal(good?.items.length, 1);
});

test("offline_uses_disk_cache", async () => {
  const cached: WirePayload = {
    generatedAt: "2026-12-09T11:00:00.000Z",
    fetchedAt: "2026-12-09T11:00:00.000Z",
    stale: false,
    notice: null,
    windowDays: 14,
    stories: [
      {
        id: "s1", title: "Sujet en cache", summary: "", summaryOutlet: "Bon", url: "https://good.example/a", desks: ["fr"],
        category: "politique", language: "fr", importance: "standard", publishedAt: "2026-12-09T09:00:00.000Z",
        sources: [], verification: "single_source",
      },
    ],
    health: [],
  };
  const payload = await loadWireWith(
    deps({
      fetchFeeds: async () => {
        throw new Error("hors ligne");
      },
      readDisk: async () => JSON.stringify({ at: NOW - 60 * 60 * 1000, payload: cached }),
    }),
    true,
  );
  assert.equal(payload.stale, true);
  assert.equal(payload.stories[0]?.title, "Sujet en cache");
  assert.match(payload.notice ?? "", /Dernière copie/);
});

test("offline_without_cache_says_so", async () => {
  const payload = await loadWireWith(
    deps({
      fetchFeeds: async () => {
        throw new Error("hors ligne");
      },
    }),
    true,
  );
  assert.equal(payload.stories.length, 0);
  assert.equal(payload.stale, true);
  assert.equal(payload.notice, "Aucune source n'a répondu.");
});

const ALL_ERRORS = async (): Promise<FeedResponse[]> =>
  feeds.map((feed) => ({ url: feed.url, status: null, body: null, error: "Adresse refusée", ms: 1 }));

function cachedPayload(): WirePayload {
  return {
    generatedAt: "2026-12-08T20:00:00.000Z", fetchedAt: "2026-12-08T20:00:00.000Z", stale: false, notice: null, windowDays: 14,
    stories: [{
      id: "old", title: "Sujet d'hier", summary: "", summaryOutlet: "Bon", url: "https://good.example/a", desks: ["fr"],
      category: "politique", language: "fr", importance: "standard", publishedAt: "2026-12-08T19:00:00.000Z",
      sources: [], verification: "single_source",
    }],
    health: [],
  };
}

test("offline_real_shape_keeps_old_disk_cache", async () => {
  let written = false;
  const payload = await loadWireWith(
    deps({
      fetchFeeds: ALL_ERRORS,
      readDisk: async () => JSON.stringify({ at: NOW - 16 * 60 * 60 * 1000, payload: cachedPayload() }),
      writeDisk: async () => {
        written = true;
      },
    }),
    true,
  );
  assert.equal(written, false);
  assert.equal(payload.stale, true);
  assert.equal(payload.stories[0]?.title, "Sujet d'hier");
});

test("offline_real_shape_keeps_remembered_copy", async () => {
  let written = false;
  const payload = await loadWireWith(
    deps({ fetchFeeds: ALL_ERRORS, writeDisk: async () => { written = true; } }),
    true,
    { at: NOW - 10 * 60 * 1000, payload: cachedPayload() },
  );
  assert.equal(written, false);
  assert.equal(payload.stale, true);
  assert.equal(payload.stories.length, 1);
});

test("story_ids_survive_rotation", async () => {
  const first = `<rss><channel>
    <item><title>Le Sénat adopte la loi de finances pour 2027</title><link>https://good.example/old</link><pubDate>Wed, 09 Dec 2026 08:00:00 +0100</pubDate></item>
    <item><title>Le Sénat adopte la loi de finances pour 2027 après un long débat</title><link>https://good.example/new</link><pubDate>Wed, 09 Dec 2026 10:00:00 +0100</pubDate></item>
  </channel></rss>`;
  const second = `<rss><channel>
    <item><title>Le Sénat adopte la loi de finances pour 2027 après un long débat</title><link>https://good.example/new</link><pubDate>Wed, 09 Dec 2026 10:00:00 +0100</pubDate></item>
  </channel></rss>`;
  const read = (body: string) => async (): Promise<FeedResponse[]> => [
    { url: "https://good.example/rss", status: 200, body, error: null, ms: 1 },
  ];
  const before = await loadWireWith(deps({ feeds: [feeds[1]!], fetchFeeds: read(first) }), true);
  const after = await loadWireWith(deps({ feeds: [feeds[1]!], fetchFeeds: read(second) }), true, { at: NOW, payload: before });
  assert.equal(before.stories.length, 1);
  assert.equal(after.stories[0]?.id, before.stories[0]?.id);
});
