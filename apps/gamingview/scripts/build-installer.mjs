/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 *
 * Lance tauri build en réécrivant les chemins de compilation
 * (dossier du projet, registre Cargo, toolchain, dossier personnel) pour
 * qu'aucun chemin de la machine de build, ni le nom d'utilisateur, ne reste
 * dans l'exe. Les chemins sont calculés ici, sur la machine qui construit :
 * rien n'est écrit en dur dans le dépôt.
 * Usage : node scripts/build-installer.mjs [arguments de tauri build, transmis tels quels].
 *         node scripts/build-installer.mjs android [arguments de tauri android build] : même réécriture pour l'APK.
 * npm run installer passe --bundles nsis ; la CI l'appelle sans --bundles pour tous les bundles.
 */

import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cargoHome = process.env.CARGO_HOME ? resolve(process.env.CARGO_HOME) : join(homedir(), ".cargo");
const rustupHome = process.env.RUSTUP_HOME ? resolve(process.env.RUSTUP_HOME) : join(homedir(), ".rustup");

// rustc applique le DERNIER préfixe qui correspond : du plus général au plus précis,
// pour que ~/.cargo devienne /cargo et non /home/.cargo.
const remaps = [
  [homedir(), "/home"],
  [rustupHome, "/rustup"],
  [cargoHome, "/cargo"],
  [root, "/gamingview"],
];

// CARGO_ENCODED_RUSTFLAGS sépare par \x1f : les chemins peuvent contenir des espaces.
const flags = [];
const existing = process.env.CARGO_ENCODED_RUSTFLAGS;
if (existing) flags.push(...existing.split("\x1f").filter(Boolean));
else if (process.env.RUSTFLAGS) flags.push(...process.env.RUSTFLAGS.split(/\s+/).filter(Boolean));
for (const [from, to] of remaps) flags.push(`--remap-path-prefix=${from}=${to}`);

const env = { ...process.env, CARGO_ENCODED_RUSTFLAGS: flags.join("\x1f") };
delete env.RUSTFLAGS;

const args = process.argv.slice(2);
const command = args[0] === "android" ? ["tauri", "android", "build", ...args.slice(1)] : ["tauri", "build", ...args];
const result = spawnSync("npx", command, {
  cwd: root,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
