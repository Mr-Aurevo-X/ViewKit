// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checksUpdatesByDefault, releasesRepo } from "@viewkit/core";
import { defaultUpdateEvery } from "../src/lib/updates";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("fréquence par défaut : quotidienne hors Linux, désactivée sous Linux (opt-in)", () => {
  assert.equal(defaultUpdateEvery(), "24");
  assert.equal(checksUpdatesByDefault("linux"), false);
  assert.match(read("src/lib/updates.ts"), /return checksUpdatesByDefault\(\) \? "24" : "off";/);
  assert.match(read("src/lib/settings.ts"), /updateEvery: defaultUpdateEvery\(\),/);
});

test("Linux lit GamingView-Linux-Releases, jamais un installateur Windows", () => {
  assert.equal(releasesRepo("Mr-Aurevo-X", "GamingView", "linux"), "Mr-Aurevo-X/GamingView-Linux-Releases");
  const rust = read("src-tauri/src/lib.rs");
  assert.match(rust, /#\[cfg\(target_os = "linux"\)\]\nconst UPDATE_URL: &str =\n\s+"https:\/\/github\.com\/Mr-Aurevo-X\/GamingView-Linux-Releases\/releases\/latest\/download\/latest\.json";/);
  assert.match(read("src/components/reader-panels.tsx"), /onLinux\(\) \? "updateFlatpak" : "updateHint"/);
});
