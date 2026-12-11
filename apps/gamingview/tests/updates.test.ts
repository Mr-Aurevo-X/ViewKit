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
import { compareVersions, decideUpdate, everyMs, parseUpdateManifest, releasePageUrl, RELEASES_PAGE } from "../src/lib/updates";

const MANIFEST = JSON.stringify({
  version: "9.1.0",
  notes: "GamingView 9.1.0",
  platforms: {
    "windows-x86_64": {
      signature: "",
      url: "https://github.com/Mr-Aurevo-X/GamingView-Releases/releases/download/v9.1.0/GamingView_9.1.0_x64-setup.exe",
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
  assert.equal(releasePageUrl(manifest?.url ?? null), "https://github.com/Mr-Aurevo-X/GamingView-Releases/releases/tag/v9.1.0");
  assert.equal(releasePageUrl("http://github.com/a/b/releases/download/v1.0.0/x.exe"), RELEASES_PAGE);
  assert.equal(releasePageUrl("https://evil.example/a/b/releases/download/v1.0.0/x.exe"), RELEASES_PAGE);
  assert.equal(releasePageUrl("https://github.com/autre/depot/releases/download/v1.0.0/x.exe"), RELEASES_PAGE);
  assert.equal(releasePageUrl("https://github.com/Mr-Aurevo-X/GamingView-Releases/releases/download/v1.0.0%2F..%2F/x.exe"), RELEASES_PAGE);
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

test("le réglage de fréquence est relu proprement", () => {
  assert.equal(loadSettings(null).updateEvery, "24");
  assert.equal(loadSettings(JSON.stringify({ updateEvery: "off" })).updateEvery, "off");
  assert.equal(loadSettings(JSON.stringify({ updateEvery: "7" })).updateEvery, "24");
  assert.equal(everyMs("start"), null);
  assert.equal(everyMs("6"), 6 * 60 * 60 * 1000);
});
