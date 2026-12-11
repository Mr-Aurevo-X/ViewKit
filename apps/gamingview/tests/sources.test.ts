/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { FEEDS, activeFeeds, customFeedUrl, feedsKey, makeCustomFeed } from "../src/lib/feeds";
import { newestPublished } from "../src/lib/rss";
import { loadSettings } from "../src/lib/settings";
import { sortForReview, sourceStatus } from "../src/lib/source-status";
import type { SourceHealth } from "../src/lib/types";
import { healthOf, type Pulled } from "../src/lib/wire";

const NOW = Date.parse("2026-12-09T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const iso = (offsetDays: number) => new Date(NOW - offsetDays * DAY).toISOString();

function source(patch: Partial<SourceHealth>): SourceHealth {
  return { id: "x", outlet: "X", desk: "gaming", ok: true, status: 200, error: null, items: 3, ms: 100, lastOk: iso(0), newest: iso(1), custom: false, ...patch };
}

test("une adresse de flux ajoutée doit être en https, sans port ni identifiants", () => {
  assert.equal(customFeedUrl(" https://exemple.fr/feed#haut "), "https://exemple.fr/feed");
  assert.equal(customFeedUrl("http://exemple.fr/feed"), null);
  assert.equal(customFeedUrl("https://exemple.fr:8443/feed"), null);
  assert.equal(customFeedUrl("https://moi:secret@exemple.fr/feed"), null);
  assert.equal(customFeedUrl("https://intranet/feed"), null);
  assert.equal(customFeedUrl("javascript:alert(1)"), null);
});

test("ajouter un flux : nom tiré du domaine, doublons et plafond refusés", () => {
  const made = makeCustomFeed({ url: "https://www.exemple.fr/rss", outlet: " ", desk: "ia", language: "fr" }, []);
  assert.ok(typeof made === "object");
  assert.equal(made.outlet, "exemple.fr");
  assert.match(made.id, /^custom-[0-9a-f]{8}$/);
  assert.equal(makeCustomFeed({ url: made.url, outlet: "", desk: "ia", language: "fr" }, [made]), "duplicate");
  assert.equal(makeCustomFeed({ url: FEEDS[0]!.url, outlet: "", desk: "ia", language: "fr" }, []), "duplicate");
  assert.equal(makeCustomFeed({ url: "ftp://exemple.fr", outlet: "", desk: "ia", language: "fr" }, []), "url");
  const full = Array.from({ length: 30 }, (_, index) => ({ ...made, id: `custom-${index.toString(16).padStart(8, "0")}`, url: `https://exemple.fr/${index}` }));
  assert.equal(makeCustomFeed({ url: "https://autre.fr/rss", outlet: "", desk: "ia", language: "fr" }, full), "full");
});

test("la liste lue retire les sources coupées et ajoute les flux de l'utilisateur", () => {
  const custom = makeCustomFeed({ url: "https://exemple.fr/rss", outlet: "Exemple", desk: "industrie", language: "en" }, []);
  assert.ok(typeof custom === "object");
  const feeds = activeFeeds({ disabledFeeds: [FEEDS[0]!.id], customFeeds: [custom] });
  assert.equal(feeds.length, FEEDS.length);
  assert.ok(!feeds.some((feed) => feed.id === FEEDS[0]!.id));
  const added = feeds.find((feed) => feed.id === custom.id);
  assert.equal(added?.homepage, "https://exemple.fr");
  assert.equal(added?.desk, "industrie");
  assert.notEqual(feedsKey(feeds), feedsKey(FEEDS));
  assert.equal(feedsKey(FEEDS), feedsKey([...FEEDS]));
});

test("les réglages écartent les sources inconnues et les flux mal formés", () => {
  const settings = loadSettings(
    JSON.stringify({
      disabledFeeds: [FEEDS[1]!.id, "inconnue", FEEDS[1]!.id, 4],
      customFeeds: [
        { id: "custom-0000abcd", outlet: "Ok", url: "https://exemple.fr/rss", desk: "ia", language: "de" },
        { id: "custom-0000abce", outlet: "Http", url: "http://exemple.fr/rss", desk: "ia", language: "fr" },
        { id: "pas-un-id", outlet: "Id", url: "https://exemple.fr/a", desk: "ia", language: "fr" },
        { id: "custom-0000abcf", outlet: "Bureau", url: "https://exemple.fr/b", desk: "sport", language: "fr" },
      ],
    }),
  );
  assert.deepEqual(settings.disabledFeeds, [FEEDS[1]!.id]);
  assert.deepEqual(settings.customFeeds.map((feed) => feed.outlet), ["Ok"]);
  assert.deepEqual(loadSettings(null).customFeeds, []);
});

test("une source est à surveiller quand elle se tait ou ne publie plus", () => {
  assert.deepEqual(sourceStatus(source({}), NOW), { level: "ok" });
  assert.deepEqual(sourceStatus(source({ ok: false, error: "HTTP 404", lastOk: iso(0.5) }), NOW), { level: "blip" });
  assert.deepEqual(sourceStatus(source({ ok: false, error: "HTTP 404", lastOk: iso(3) }), NOW), { level: "watch", reason: "failing", days: 3 });
  assert.deepEqual(sourceStatus(source({ ok: false, error: "HTTP 404", lastOk: null }), NOW), { level: "watch", reason: "failing", days: null });
  assert.deepEqual(sourceStatus(source({ newest: iso(20) }), NOW), { level: "watch", reason: "quiet", days: 20 });
  assert.deepEqual(sourceStatus(source({ newest: null }), NOW), { level: "watch", reason: "quiet", days: null });
  const sorted = sortForReview([source({ id: "a", outlet: "A" }), source({ id: "b", outlet: "B", newest: iso(30) })], NOW);
  assert.deepEqual(sorted.map((entry) => entry.id), ["b", "a"]);
});

test("l'état d'une source garde la dernière lecture réussie quand elle échoue", () => {
  const feed = FEEDS[0]!;
  const failed: Pulled = { feed, ok: false, status: 500, error: "HTTP 500", ms: 40, items: [], newest: null };
  const previous = source({ id: feed.id, lastOk: iso(4), newest: iso(5) });
  const kept = healthOf(failed, previous, NOW);
  assert.equal(kept.lastOk, iso(4));
  assert.equal(kept.newest, iso(5));
  assert.equal(kept.custom, false);
  const fresh = healthOf({ ...failed, ok: true, status: 200, error: null, newest: iso(1) }, previous, NOW);
  assert.equal(fresh.lastOk, new Date(NOW).toISOString());
  assert.equal(fresh.newest, iso(1));
});

test("la date du dernier article ignore la fenêtre de quatorze jours", () => {
  const xml = `<rss><channel>
    <item><title>Vieux</title><link>https://exemple.fr/1</link><pubDate>Mon, 02 Mar 2026 10:00:00 GMT</pubDate></item>
    <item><title>Moins vieux</title><link>https://exemple.fr/2</link><pubDate>Wed, 01 Apr 2026 10:00:00 GMT</pubDate></item>
  </channel></rss>`;
  assert.equal(newestPublished(xml), "2026-04-01T10:00:00.000Z");
  assert.equal(newestPublished("<rss><channel></channel></rss>"), null);
});
