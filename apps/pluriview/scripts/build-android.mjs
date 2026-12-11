// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

// Construit l'APK Android signé, avec les mêmes réécritures de chemins que
// build-installer.mjs : aucun chemin de la machine de build dans la bibliothèque Rust.
// The signing key stays outside the repository: PLURIVIEW_ANDROID_KEYSTORE (a storeFile /
// password / keyAlias properties file), by default
// ~/.mr-aurevo-x/android/pluriview/android-keystore.properties.
// Sortie : dist-android/PluriView_<version>_android.apk

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const cargoHome = process.env.CARGO_HOME ? resolve(process.env.CARGO_HOME) : join(homedir(), ".cargo");
const rustupHome = process.env.RUSTUP_HOME ? resolve(process.env.RUSTUP_HOME) : join(homedir(), ".rustup");
const sdk = process.env.ANDROID_HOME ?? join(process.env.LOCALAPPDATA ?? homedir(), "Android", "Sdk");

const keystore = resolve(
  process.env.PLURIVIEW_ANDROID_KEYSTORE ?? join(homedir(), ".mr-aurevo-x", "android", "pluriview", "android-keystore.properties"),
);
if (!existsSync(keystore)) {
  console.error(`Clé de signature introuvable : ${keystore}`);
  process.exit(1);
}

const remaps = [
  [homedir(), "/home"],
  [rustupHome, "/rustup"],
  [cargoHome, "/cargo"],
  [root, "/pluriview"],
];
const flags = [];
const existing = process.env.CARGO_ENCODED_RUSTFLAGS;
if (existing) flags.push(...existing.split("\x1f").filter(Boolean));
for (const [from, to] of remaps) flags.push(`--remap-path-prefix=${from}=${to}`);

const env = { ...process.env, CARGO_ENCODED_RUSTFLAGS: flags.join("\x1f"), PLURIVIEW_ANDROID_KEYSTORE: keystore };
delete env.RUSTFLAGS;
env.ANDROID_HOME ??= sdk;
if (!env.NDK_HOME) {
  const ndk = join(sdk, "ndk");
  const versions = existsSync(ndk) ? spawnSync("cmd", ["/c", "dir", "/b", ndk], { encoding: "utf8" }).stdout.trim().split(/\r?\n/) : [];
  if (versions[0]) env.NDK_HOME = join(ndk, versions.sort().at(-1));
}

const result = spawnSync("npx", ["tauri", "android", "build", "--apk", "--target", "aarch64", ...process.argv.slice(2)], {
  cwd: root,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
if (result.status !== 0) process.exit(result.status ?? 1);

const apk = join(root, "src-tauri", "gen", "android", "app", "build", "outputs", "apk", "universal", "release", "app-universal-release.apk");
mkdirSync(join(root, "dist-android"), { recursive: true });
const out = join(root, "dist-android", `PluriView_${version}_android.apk`);
copyFileSync(apk, out);
console.log(`APK : ${out}`);
