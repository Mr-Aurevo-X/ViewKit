/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DESK_IDS } from "../src/lib/desks";
import { FEEDS } from "../src/lib/feeds";
import { domainOf } from "../src/lib/text";

test("feeds_are_https_unique", () => {
  assert.ok(FEEDS.length > 0);
  assert.equal(new Set(FEEDS.map((feed) => feed.id)).size, FEEDS.length);
  assert.equal(new Set(FEEDS.map((feed) => feed.url)).size, FEEDS.length);
  for (const feed of FEEDS) {
    assert.equal(new URL(feed.url).protocol, "https:", feed.id);
    assert.equal(new URL(feed.homepage).protocol, "https:", feed.id);
  }
});

test("each_desk_has_enough_domains", () => {
  for (const desk of DESK_IDS) {
    const domains = new Set(FEEDS.filter((feed) => feed.desk === desk).map((feed) => domainOf(feed.homepage)));
    assert.ok(domains.size >= 4, `${desk}: ${domains.size} domaines`);
  }
});

test("feeds_documented", () => {
  const doc = readFileSync(new URL("../docs/sources.md", import.meta.url), "utf8");
  for (const feed of FEEDS) assert.ok(doc.includes(feed.url), `${feed.id} absent de docs/sources.md`);
});
