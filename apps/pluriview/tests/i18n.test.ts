/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { deskLabel, noticeText, t } from "../src/i18n/index";
import { en, fr, nl } from "../src/i18n/messages";
import { DESK_IDS } from "../src/lib/desks";
import { GLOSSARY } from "../src/lib/glossary";
import { newStoryCount } from "../src/lib/fresh";
import type { WirePayload } from "../src/lib/types";

test("every_key_in_three_languages", () => {
  const keys = Object.keys(fr).sort();
  assert.deepEqual(Object.keys(en).sort(), keys);
  assert.deepEqual(Object.keys(nl).sort(), keys);
  for (const dictionary of [fr, en, nl]) {
    for (const [key, value] of Object.entries(dictionary)) assert.ok(value.trim(), key);
  }
});

test("no_old_brand", () => {
  for (const dictionary of [fr, en, nl]) {
    for (const [key, value] of Object.entries(dictionary)) {
      assert.ok(!/GamingView|Plurivue\b|\bGaming\b|\bIA\b|\bAI\b|Pricify|PriceDrift/.test(value), `${key}: ${value}`);
    }
  }
});

test("desks_have_labels_in_three_languages", () => {
  assert.deepEqual(DESK_IDS, ["be", "fr", "lu", "eu", "world"]);
  assert.equal(deskLabel("be", "fr"), "Belgique");
  assert.equal(deskLabel("be", "nl"), "België");
  assert.equal(deskLabel("world", "en"), "World");
});

test("notices_translate", () => {
  assert.equal(noticeText("2 sources muettes sur 40.", "en"), "2 silent sources out of 40.");
  assert.equal(noticeText("1 source muette sur 40.", "nl"), t("nl", "noticeSilentOne", { n: 1, total: 40 }));
  assert.equal(noticeText("Aucune source n'a répondu.", "nl"), t("nl", "noticeEmpty"));
});

test("glossary_has_three_languages", () => {
  for (const entry of GLOSSARY) {
    for (const ui of ["fr", "en", "nl"] as const) {
      assert.ok(entry.term[ui]?.trim(), `${entry.id} term ${ui}`);
      assert.ok(entry.definition[ui]?.trim(), `${entry.id} definition ${ui}`);
    }
  }
});

test("fresh_counts_only_new_ids", () => {
  const base = { generatedAt: "", fetchedAt: "", stale: false, notice: null, windowDays: 14, health: [] };
  const story = (id: string) => ({
    id, title: id, summary: "", summaryOutlet: "", url: "https://a.example/", desks: ["be" as const], category: "politique",
    language: "fr" as const, importance: "standard" as const, publishedAt: "2026-12-09T10:00:00Z", sources: [], verification: "single_source" as const,
  });
  const before: WirePayload = { ...base, stories: [story("a"), story("b")] };
  const after: WirePayload = { ...base, stories: [story("b"), story("c"), story("d")] };
  assert.equal(newStoryCount(before, after), 2);
});
