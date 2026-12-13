// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Les workflows sont à la racine du monorepo ViewKit.
const ci = readFileSync(new URL("../../../.github/workflows/ci-cryptoview.yml", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const windowsYml = readFileSync(new URL("../../../.github/workflows/windows.yml", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  scripts: Record<string, string>;
};

/** Lignes d'un job, de son en-tête jusqu'au job suivant. */
function job(name: string, source = ci): string {
  const start = source.search(new RegExp(`^  ${name}:\s*$`, "m"));
  assert.ok(start >= 0, `job ${name} absent du workflow`);
  const rest = source.slice(start + 1);
  const next = rest.search(/^  [\w-]+:\s*$/m);
  return next >= 0 ? rest.slice(0, next) : rest;
}

test("la CI tourne sur les PR et sur main", () => {
  assert.match(ci, /^on:\s*$/m);
  assert.match(ci, /^\s+pull_request:/m);
  assert.match(ci, /push:\s*\n\s+branches:\s*\[main\]/);
});

test("le job check lance npm run check puis le build", () => {
  const check = job("check");
  assert.match(check, /runs-on: ubuntu-latest/);
  assert.match(check, /run: npm ci/);
  assert.match(check, /run: npm run check\n\s+working-directory: apps\/cryptoview/);
  assert.match(check, /run: npm run build\n\s+working-directory: apps\/cryptoview/);
});

test("le job windows, à la demande, teste Rust et construit par le script qui retire les chemins", () => {
  assert.match(windowsYml, /^on:\s*\n\s+workflow_dispatch:/m);
  assert.match(windowsYml, /options: \[[^\]]*\bcryptoview\b[^\]]*\]/);
  const windows = job("windows", windowsYml);
  assert.match(windows, /runs-on: windows-latest/);
  assert.match(windows, /cargo test/);
  assert.match(windows, /node scripts\/build-installer\.mjs/);
  assert.match(windows, /name: \$\{\{ inputs\.app \}\}-windows/);
  assert.match(windows, /if-no-files-found: error/);
});

test("le script check enchaîne typecheck, lint et tests", () => {
  assert.equal(pkg.scripts.check, "npm run typecheck && npm run lint && npm test");
});

test("l'installeur passe par scripts/build-installer.mjs", () => {
  assert.match(pkg.scripts.installer ?? "", /^node scripts\/build-installer\.mjs\b/);
});
