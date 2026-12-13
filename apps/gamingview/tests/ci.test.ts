/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Les workflows sont à la racine du monorepo ViewKit.
const ci = readFileSync(new URL("../../../.github/workflows/ci-gamingview.yml", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const windows = readFileSync(new URL("../../../.github/workflows/windows.yml", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };

test("la CI lance npm run check et annule le run précédent d'une branche", () => {
  assert.match(ci, /^\s*-\s*run:\s*npm run check\n\s+working-directory: apps\/gamingview\s*$/m);
  assert.match(ci, /"apps\/gamingview\/\*\*"/);
  assert.match(ci, /^\s{2}check:\s*$/m);
  assert.match(ci, /cancel-in-progress:\s*true/);
  assert.doesNotMatch(ci, /windows-latest/);
});

test("le build Windows sur GitHub se lance seulement à la main", () => {
  assert.match(windows, /^on:\s*\n\s+workflow_dispatch:\s*$/m);
  assert.match(windows, /options: \[[^\]]*\bgamingview\b[^\]]*\]/);
  assert.doesNotMatch(windows, /pull_request|push:/);
  assert.match(windows, /^\s*run:\s*node scripts\/build-installer\.mjs\s*$/m);
  assert.match(windows, /name:\s*\$\{\{ inputs\.app \}\}-windows/);
});

test("npm run verify refait en local ce que faisait le job Windows", () => {
  for (const step of ["npm run check", "npm run build", "cargo test", "npm run installer", "scan-build-paths.mjs"]) {
    assert.ok(pkg.scripts.verify.includes(step), step);
  }
});

test("check enchaîne types, lint et tests ; installer passe par le script", () => {
  assert.equal(pkg.scripts.check, "npm run typecheck && npm run lint && npm test");
  assert.match(pkg.scripts.installer, /^node scripts\/build-installer\.mjs\b/);
  assert.match(pkg.scripts.installer, /--bundles nsis/);
});

test("le script de build transmet les arguments tels quels à tauri build", () => {
  const script = readFileSync("scripts/build-installer.mjs", "utf8");
  assert.match(script, /const args = process\.argv\.slice\(2\);/);
  assert.match(script, /\["tauri", "build", \.\.\.args\]/);
  assert.match(script, /\["tauri", "android", "build", \.\.\.args\.slice\(1\)\]/);
  assert.match(script, /CARGO_ENCODED_RUSTFLAGS/);
});

test("l'APK passe par le même script que l'exe", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
  assert.match(pkg.scripts.android, /^node scripts\/build-installer\.mjs android /);
});
