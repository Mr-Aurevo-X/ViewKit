// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { updateFailure } from "../src/lib/desktop";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("un dépôt de releases absent ou privé donne un message clair, non bloquant", () => {
  assert.deepEqual(updateFailure("HTTP 404", true), { key: "updNoRelease" });
  assert.deepEqual(updateFailure("HTTP 403", true), { key: "updNoRelease" });
  assert.deepEqual(updateFailure("HTTP 500", true), { key: "updFailed", error: "HTTP 500" });
  assert.deepEqual(updateFailure("GitHub injoignable", true), { key: "updFailed", error: "GitHub injoignable" });
  // Windows : jamais le message Flatpak.
  assert.deepEqual(updateFailure("HTTP 403", false), { key: "updFailed", error: "HTTP 403" });
  assert.deepEqual(updateFailure("HTTP 404", false), { key: "updFailed", error: "HTTP 404" });
});

test("sous Linux la case part décochée et l'aide parle de Flatpak", () => {
  const settings = read("src/components/update-settings.tsx");
  assert.match(settings, /useState\(checksUpdatesByDefault\(\)\)/);
  assert.match(settings, /onLinux\(\) \? "updHintLinux" : "updHint"/);
});

test("le backend lit le dépôt de releases de la plateforme, opt-in sous Linux", () => {
  const rust = read("src-tauri/src/lib.rs");
  assert.match(rust, /#\[cfg\(target_os = "linux"\)\]\nconst RELEASES_REPO: &str = "Mr-Aurevo-X\/CryptoView-Linux";/);
  assert.match(rust, /#\[cfg\(not\(target_os = "linux"\)\)\]\nconst RELEASES_REPO: &str = "Mr-Aurevo-X\/CryptoView-Releases";/);
  assert.match(rust, /viewkit_platform::check_updates_enabled\(/);
});
