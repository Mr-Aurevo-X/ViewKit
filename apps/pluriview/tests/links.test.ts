// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { externalUrl } from "../src/lib/links";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const APP = "http://tauri.localhost";

test("external_https_links_go_to_the_browser", () => {
  assert.equal(
    externalUrl("https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/tag/v2.0.1", APP),
    "https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/tag/v2.0.1",
  );
  assert.equal(externalUrl("https://www.lesoir.be/123/article?x=1", APP), "https://www.lesoir.be/123/article?x=1");
});

test("other_links_stay_in_the_app", () => {
  assert.equal(externalUrl("http://example.com/", APP), null);
  assert.equal(externalUrl("javascript:alert(1)", APP), null);
  assert.equal(externalUrl("mailto:a@b.c", APP), null);
  assert.equal(externalUrl("https://tauri.localhost/page", "https://tauri.localhost"), null);
  assert.equal(externalUrl("pas une url", APP), null);
});

test("opener_plugin_is_wired", () => {
  const main = read("src/main.tsx");
  assert.match(main, /externalUrl\(/);
  assert.match(main, /@tauri-apps\/plugin-opener/);
  assert.match(read("src-tauri/src/lib.rs"), /\.plugin\(tauri_plugin_opener::init\(\)\)/);
  assert.match(read("src-tauri/Cargo.toml"), /^tauri-plugin-opener = "=2\.7\.3"$/m);
  const pkg = JSON.parse(read("package.json")) as { dependencies: Record<string, string> };
  assert.equal(pkg.dependencies["@tauri-apps/plugin-opener"], "2.7.3");
  const caps = JSON.parse(read("src-tauri/capabilities/default.json")) as { permissions: unknown[] };
  assert.ok(!caps.permissions.includes("opener:default"), "opener scope stays limited to https");
  assert.ok(
    caps.permissions.some(
      (entry) => JSON.stringify(entry) === JSON.stringify({ identifier: "opener:allow-open-url", allow: [{ url: "https://*" }] }),
    ),
  );
});
