/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { APP_VERSION } from "../src/lib/appVersion";
import { loadSettings } from "../src/lib/settings";
import { compareVersions, decideUpdate, everyMs, parseUpdateManifest, releasePageUrl, RELEASES_PAGE, updateBanner } from "../src/lib/updates";

const MANIFEST = JSON.stringify({
  version: "9.1.0",
  notes: "PluriView 9.1.0",
  platforms: {
    "windows-x86_64": {
      signature: "",
      url: "https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/download/v9.1.0/PluriView_9.1.0_x64-setup.exe",
    },
  },
});

test("la version affichée suit package.json, tauri.conf.json et Cargo.toml", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
  const conf = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")) as { version: string };
  const cargo = readFileSync("src-tauri/Cargo.toml", "utf8").match(/^version = "([^"]+)"/m)?.[1];
  assert.equal(pkg.version, APP_VERSION);
  assert.equal(conf.version, APP_VERSION);
  assert.equal(cargo, APP_VERSION);
});

test("le manifeste donne la version et la page de publication", () => {
  const manifest = parseUpdateManifest(MANIFEST);
  assert.equal(manifest?.version, "9.1.0");
  assert.equal(releasePageUrl(manifest?.url ?? null), "https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/tag/v9.1.0");
  assert.equal(releasePageUrl("http://github.com/a/b/releases/download/v1.0.0/x.exe"), RELEASES_PAGE);
  assert.equal(releasePageUrl("https://evil.example/a/b/releases/download/v1.0.0/x.exe"), RELEASES_PAGE);
  assert.equal(releasePageUrl("https://github.com/someone/PluriView-Releases/releases/download/v1.0.0/x.exe"), RELEASES_PAGE);
  assert.equal(releasePageUrl("https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/download/latest/x.exe"), RELEASES_PAGE);
  assert.equal(parseUpdateManifest('{"version":"latest"}'), null);
  assert.equal(parseUpdateManifest("pas du json"), null);
});

test("compare les versions par nombre, pas par texte", () => {
  assert.ok(compareVersions("0.10.0", "0.9.9") > 0);
  assert.equal(compareVersions("1.2.0", "1.2.0"), 0);
  assert.ok(compareVersions("1.1.9", "1.2.0") < 0);
});

test("décide entre à jour, disponible, rien de publié et erreur", () => {
  assert.equal(decideUpdate("1.0.0", { status: 200, body: MANIFEST }).phase, "available");
  assert.equal(decideUpdate("9.1.0", { status: 200, body: MANIFEST }).phase, "current");
  assert.equal(decideUpdate("9.2.0", { status: 200, body: MANIFEST }).phase, "current");
  assert.equal(decideUpdate("1.0.0", { status: 404, body: null }).phase, "none");
  assert.deepEqual(decideUpdate("1.0.0", { status: null, body: null }), { phase: "error", code: "network" });
  assert.deepEqual(decideUpdate("1.0.0", { status: 200, body: "{}" }), { phase: "error", code: "invalid" });
});

test("le manifeste se lit sur le dépôt PluriView-Releases", () => {
  assert.equal(RELEASES_PAGE, "https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/latest");
});

test("le réglage de fréquence est relu proprement", () => {
  assert.equal(loadSettings(null).updateEvery, "24");
  assert.equal(loadSettings(JSON.stringify({ updateEvery: "off" })).updateEvery, "off");
  assert.equal(loadSettings(JSON.stringify({ updateEvery: "7" })).updateEvery, "24");
  assert.equal(everyMs("start"), null);
  assert.equal(everyMs("6"), 6 * 60 * 60 * 1000);
});

test("les scripts de publication visent PluriView-Releases", () => {
  for (const file of ["scripts/release-manifest.mjs", "scripts/publish-release.mjs"]) {
    const text = readFileSync(file, "utf8");
    assert.ok(text.includes("Mr-Aurevo-X/PluriView-Releases"), file);
    assert.ok(!/GamingView|-data\b/.test(text), file);
  }
});

test("le bandeau de mise à jour suit la phase et le bouton Plus tard", () => {
  const available = decideUpdate("1.0.0", { status: 200, body: MANIFEST });
  assert.equal(updateBanner(available, null)?.version, "9.1.0");
  assert.equal(updateBanner(available, null)?.page, "https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/tag/v9.1.0");
  assert.equal(updateBanner(available, "9.1.0"), null);
  assert.equal(updateBanner({ phase: "current", version: "2.0.0" }, null), null);
  assert.equal(updateBanner({ phase: "error", code: "network" }, null), null);
});

test("l'installeur passe par le script qui retire les chemins de build", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
  assert.equal(pkg.scripts.installer, "node scripts/build-installer.mjs --bundles nsis");
  assert.match(pkg.scripts.release, /^node scripts\/publish-release\.mjs --preflight && npm run installer &&/);
  const publish = readFileSync("scripts/publish-release.mjs", "utf8");
  assert.ok(publish.includes('"status", "--porcelain"'), "publication sans contrôle des modifications non commitées");
  assert.ok(publish.includes('"@{u}..HEAD"'), "publication sans contrôle du push");
  const script = readFileSync("scripts/build-installer.mjs", "utf8");
  assert.ok(script.includes("SPDX-License-Identifier: GPL-3.0-or-later"));
  assert.ok(script.includes("--remap-path-prefix="));
  assert.ok(script.includes('split("\\x1f")') && script.includes('join("\\x1f")'));
  assert.ok(!/[A-Z]:\\|\/Users\/|\/home\//i.test(script), "aucun chemin en dur");
  // CI sobre : Ubuntu seulement, sur les PR. Windows (cargo test, installateur) se vérifie en local.
  const ci = readFileSync("../../.github/workflows/ci-pluriview.yml", "utf8"); // racine du monorepo
  assert.ok(!/windows-latest|self-hosted/.test(ci), "pas de machine Windows dans la CI");
  assert.ok(!/push:/.test(ci), "pas de second run au merge");
  assert.ok(ci.includes("cancel-in-progress: true"));
  assert.ok(!/run: npm run tauri build/.test(ci));
});
