/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { FEEDS } from "../src/lib/feeds";
import { SERVICE_SOURCES, sourceRows } from "../src/lib/rights";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("sources_page_lists_everything", () => {
  const rows = sourceRows();
  for (const feed of FEEDS) assert.ok(rows.some((row) => row.id === feed.id && row.url === feed.homepage), feed.id);
  for (const host of ["query1.finance.yahoo.com", "data-api.ecb.europa.eu", "api.mymemory.translated.net", "github.com"]) {
    assert.ok(SERVICE_SOURCES.some((row) => row.host === host), host);
  }
  assert.ok(rows.every((row) => row.terms.startsWith("terms")));
});

test("notices_present", () => {
  const notices = read("THIRD_PARTY_NOTICES.md");
  for (const name of ["Outfit", "JetBrains Mono", "SIL Open Font License", "Yahoo Finance", "European Central Bank", "MyMemory"]) {
    assert.ok(notices.includes(name), name);
  }
  const pkg = JSON.parse(read("package.json")) as { dependencies: Record<string, string> };
  for (const name of Object.keys(pkg.dependencies)) assert.ok(notices.includes(name), name);
  for (const crate of ["reqwest", "serde", "serde_json", "tauri", "tokio", "url"]) assert.ok(notices.includes(`\`${crate}\``), crate);
  assert.ok(!/Pricify|PriceDrift|pricedrift|CoinGecko/.test(notices));
});

test("privacy_lists_hosts", () => {
  const privacy = read("PRIVACY.md");
  for (const host of ["query1.finance.yahoo.com", "data-api.ecb.europa.eu", "api.mymemory.translated.net", "docs/sources.md", "be.pluriview.desktop", "PluriView-Releases"]) {
    assert.ok(privacy.includes(host), host);
  }
  assert.ok(!/laws?-cache|Laws tab|sources-lois|followed actors|about sixty/.test(privacy));
});

test("security_lists_update_host", () => {
  assert.ok(read("SECURITY.md").includes("PluriView-Releases"));
});

test("wire_schema_matches_pluriview", () => {
  const schema = JSON.parse(read("schema/wire.schema.json")) as {
    title: string;
    $defs: { story: { required: string[]; properties: { desks: { items: { enum: string[] } } } } };
  };
  assert.equal(schema.title, "PluriView wire");
  assert.deepEqual(schema.$defs.story.properties.desks.items.enum, ["be", "fr", "lu", "eu", "world"]);
  assert.ok(!schema.$defs.story.required.includes("actors"));
});
