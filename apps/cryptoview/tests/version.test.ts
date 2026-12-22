// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { APP_VERSION } from "../src/lib/appVersion";

test("la version affichée suit package.json, tauri.conf.json et Cargo.toml", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
  const conf = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")) as { version: string };
  const cargo = readFileSync("src-tauri/Cargo.toml", "utf8").match(/^version = "([^"]+)"/m)?.[1];
  assert.equal(pkg.version, APP_VERSION);
  assert.equal(conf.version, APP_VERSION);
  assert.equal(cargo, APP_VERSION);
});
