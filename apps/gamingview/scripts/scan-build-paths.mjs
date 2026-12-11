/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 *
 * Cherche dans les binaires construits (exe Windows, bibliothèque de l'APK) les chemins
 * de la machine de build : dossier personnel, registre Cargo, toolchain, dossier du projet.
 * Usage : node scripts/scan-build-paths.mjs [fichiers…] ; sans argument, les binaires présents.
 */

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const defaults = [
  join(root, "src-tauri/target/release/gamingview.exe"),
  join(root, "src-tauri/target/aarch64-linux-android/release/libgamingview_lib.so"),
];
const files = process.argv.length > 2 ? process.argv.slice(2) : defaults.filter((file) => existsSync(file));
if (files.length === 0) {
  console.error("Aucun binaire à analyser : construire d'abord (npm run installer ou npm run android).");
  process.exit(1);
}

const home = homedir();
const needles = [home, home.replaceAll("\\", "/"), basename(home), ".cargo\registry", ".cargo/registry", ".rustup", root, root.replaceAll("\\", "/")];

let found = 0;
for (const file of files) {
  const bytes = readFileSync(file).toString("latin1");
  for (const needle of new Set(needles)) {
    let count = 0;
    for (let at = bytes.indexOf(needle); at !== -1; at = bytes.indexOf(needle, at + 1)) count += 1;
    if (count > 0) console.error(`${file} : ${count} × ${needle}`);
    found += count;
  }
}
console.log(found === 0 ? `Aucun chemin de la machine de build dans ${files.length} binaire(s).` : `${found} chemin(s) trouvé(s).`);
process.exit(found === 0 ? 0 : 1);
