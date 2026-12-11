/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 *
 * Publie l'installateur et latest.json sur le dépôt public GamingView-Releases.
 * Le code reste dans le dépôt privé GamingView. Il faut être connecté à gh (gh auth status).
 * Usage : npm run release (vérifie l'arbre git, construit, écrit latest.json, puis publie).
 * Refuse de publier si l'arbre a des modifications non commitées ou si HEAD n'est pas poussé.
 * `--preflight` fait seulement cette vérification.
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Ne jamais publier un binaire qui ne correspond pas à un commit poussé.
function git(args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
}
function refuse(message) {
  console.error(`Publication refusée : ${message}`);
  process.exit(1);
}
let dirty;
try {
  dirty = git(["status", "--porcelain", "--untracked-files=normal"]);
} catch {
  refuse("ce dossier n'est pas un dépôt git lisible.");
}
if (dirty) refuse(`l'arbre a des modifications non commitées :\n${dirty}`);
let unpushed;
try {
  unpushed = git(["rev-list", "--count", "@{u}..HEAD"]);
} catch {
  refuse("la branche courante n'a pas de branche amont (git push -u).");
}
if (unpushed !== "0") refuse(`${unpushed} commit(s) non poussé(s). Lance git push d'abord.`);
if (process.argv.includes("--preflight")) {
  console.log("Arbre propre et HEAD poussé.");
  process.exit(0);
}

const REPO = "Mr-Aurevo-X/GamingView-Releases";
const version = JSON.parse(readFileSync("package.json", "utf8")).version;
const tag = `v${version}`;
const dir = process.env.NSIS_DIR ?? "src-tauri/target/release/bundle/nsis";

const installer = existsSync(dir) ? readdirSync(dir).find((name) => name.endsWith("-setup.exe") && name.includes(version)) : undefined;
const manifestPath = join(dir, "latest.json");
if (!installer || !existsSync(manifestPath)) {
  console.error(`Installateur ${version} ou latest.json introuvable dans ${dir}. Lance d'abord npm run installer puis node scripts/release-manifest.mjs.`);
  process.exit(1);
}
if (JSON.parse(readFileSync(manifestPath, "utf8")).version !== version) {
  console.error("latest.json ne correspond pas à la version de package.json.");
  process.exit(1);
}

const exists = (() => {
  try {
    execFileSync("gh", ["release", "view", tag, "-R", REPO], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();
if (exists) {
  console.error(`${tag} existe déjà sur ${REPO}. Monte la version avant de republier.`);
  process.exit(1);
}

const sha256 = createHash("sha256").update(readFileSync(join(dir, installer))).digest("hex");

const notes = [
  `Windows installer for GamingView ${version}.`,
  "",
  "Download `" + installer + "` and run it. The binary is not code-signed: Windows SmartScreen may ask you to choose \"Run anyway\".",
  "",
  "**SHA-256**",
  "",
  "```",
  `${sha256}  ${installer}`,
  "```",
  "",
  "Check it before running the installer: `Get-FileHash .\\" + installer + " -Algorithm SHA256`.",
  "",
  "`latest.json` is read by the installed app to check for a newer version. Nothing downloads or installs by itself.",
  "",
  "GPL-3.0-or-later · Copyright (C) 2026 Mr-Aurevo-X.",
].join("\n");

execFileSync(
  "gh",
  ["release", "create", tag, join(dir, installer), manifestPath, "-R", REPO, "--title", `GamingView ${tag}`, "--notes", notes, "--latest"],
  { stdio: "inherit" },
);
console.log(`Publié : https://github.com/${REPO}/releases/tag/${tag}`);
