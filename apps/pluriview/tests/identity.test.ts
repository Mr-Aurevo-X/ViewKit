// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { APP_VERSION } from "../src/lib/appVersion";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("version_is_aligned", () => {
  const pkg = JSON.parse(read("package.json")) as { version: string };
  const tauri = JSON.parse(read("src-tauri/tauri.conf.json")) as { version: string };
  const cargo = read("src-tauri/Cargo.toml").match(/^version\s*=\s*"([^"]+)"/m)?.[1];
  assert.equal(pkg.version, "2.2.0");
  assert.equal(tauri.version, "2.2.0");
  assert.equal(cargo, "2.2.0");
  assert.equal(APP_VERSION, "2.2.0");
});

test("identity_is_pluriview", () => {
  const pkg = JSON.parse(read("package.json")) as { name: string };
  const tauri = JSON.parse(read("src-tauri/tauri.conf.json")) as { productName: string; identifier: string };
  assert.equal(tauri.productName, "PluriView");
  assert.equal(tauri.identifier, "be.pluriview.desktop");
  assert.equal(pkg.name, "pluriview");
  assert.match(read("src-tauri/src/lib.rs"), /const USER_AGENT: &str = concat!\(\s*"PluriView\/",\s*env!\("CARGO_PKG_VERSION"\)/);
});

test("version_shown_like_sibling_apps", () => {
  for (const file of ["src/components/app-shell.tsx", "src/App.tsx"]) {
    assert.match(read(file), /PluriView <span className="app-version">v\{APP_VERSION\}<\/span>/, file);
  }
  assert.doesNotMatch(read("src/components/title-bar.tsx"), /APP_VERSION/);
  assert.ok(
    read("src/styles.css").includes(
      ".app-version { font-family: var(--mono); font-size: 0.42em; font-weight: 400; color: var(--ink-soft); vertical-align: middle; margin-left: 0.35rem; letter-spacing: 0; }",
    ),
  );
});
