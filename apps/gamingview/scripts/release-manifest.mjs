/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 *
 * Écrit latest.json à côté de l'installateur NSIS, pour la vérification de version de l'application.
 * Usage : node scripts/release-manifest.mjs (tag lu dans package.json, ou RELEASE_TAG=vX.Y.Z)
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const REPO = "Mr-Aurevo-X/GamingView-Releases";

const tag = process.env.RELEASE_TAG ?? `v${JSON.parse(readFileSync("package.json", "utf8")).version}`;
if (!/^v\d+\.\d+\.\d+$/.test(tag)) {
  console.error(`Tag attendu vX.Y.Z, reçu ${tag || "(vide)"}`);
  process.exit(1);
}
const version = tag.slice(1);

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const conf = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
const cargo = readFileSync("src-tauri/Cargo.toml", "utf8").match(/^version = "([^"]+)"/m)?.[1];
const app = readFileSync("src/lib/appVersion.ts", "utf8").match(/APP_VERSION = "([^"]+)"/)?.[1];
for (const [name, value] of [["package.json", pkg.version], ["tauri.conf.json", conf.version], ["Cargo.toml", cargo], ["appVersion.ts", app]]) {
  if (value !== version) {
    console.error(`${name} est en ${value}, le tag est ${tag}.`);
    process.exit(1);
  }
}

const dir = process.env.NSIS_DIR ?? "src-tauri/target/release/bundle/nsis";
const installer = existsSync(dir) ? readdirSync(dir).find((name) => name === `GamingView_${version}_x64-setup.exe`) : undefined;
if (!installer) {
  console.error(`Installateur introuvable dans ${dir}`);
  process.exit(1);
}
const sigPath = join(dir, `${installer}.sig`);
const signature = existsSync(sigPath) ? readFileSync(sigPath, "utf8").trim() : "";

const notes = process.env.RELEASE_NOTES?.trim() || `GamingView ${version}`;
const manifest = {
  version,
  notes,
  pub_date: new Date().toISOString(),
  platforms: {
    "windows-x86_64": {
      signature,
      url: `https://github.com/${REPO}/releases/download/${tag}/${encodeURIComponent(installer)}`,
    },
  },
};
writeFileSync(join(dir, "latest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`latest.json écrit pour ${version} (${installer}).`);
