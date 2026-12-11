// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

// Construit PluriView en réécrivant les chemins de compilation (dossier du projet,
// registre Cargo, toolchain, dossier personnel) pour qu'aucun chemin de la machine
// de build, ni le nom d'utilisateur, ne reste dans l'exe. Les chemins sont calculés
// ici, sur la machine qui construit (poste local ou runner de la CI) : rien en dur.
// Les arguments sont transmis tels quels à `tauri build` (ex. --bundles nsis).

import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cargoHome = process.env.CARGO_HOME ? resolve(process.env.CARGO_HOME) : join(homedir(), ".cargo");
const rustupHome = process.env.RUSTUP_HOME ? resolve(process.env.RUSTUP_HOME) : join(homedir(), ".rustup");

// Du plus précis au plus large : rustc applique le dernier préfixe qui correspond.
const remaps = [
  [homedir(), "/home"],
  [rustupHome, "/rustup"],
  [cargoHome, "/cargo"],
  [root, "/pluriview"],
];

const flags = [];
const existing = process.env.CARGO_ENCODED_RUSTFLAGS;
if (existing) flags.push(...existing.split("\x1f").filter(Boolean));
else if (process.env.RUSTFLAGS) flags.push(...process.env.RUSTFLAGS.split(/\s+/).filter(Boolean));
for (const [from, to] of remaps) flags.push(`--remap-path-prefix=${from}=${to}`);

const env = { ...process.env, CARGO_ENCODED_RUSTFLAGS: flags.join("\x1f") };
delete env.RUSTFLAGS;

const result = spawnSync("npx", ["tauri", "build", ...process.argv.slice(2)], {
  cwd: root,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
