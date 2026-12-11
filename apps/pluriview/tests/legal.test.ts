/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path: string) => readFileSync(`${root}${path}`, "utf8");
const COPYRIGHT = "Copyright (C) 2026 Mr-Aurevo-X";
const SPDX = "SPDX-License-Identifier: GPL-3.0-or-later";

function sources(dir: string, pattern: RegExp): string[] {
  return (readdirSync(`${root}${dir}`, { recursive: true }) as string[])
    .map((entry) => `${dir}/${entry.replaceAll("\\", "/")}`)
    .filter((path) => pattern.test(path) && !path.includes("/fixtures/"));
}

test("every_source_has_header", () => {
  const files = [
    ...sources("src", /\.(ts|tsx)$/),
    ...sources("src-tauri/src", /\.rs$/),
    ...sources("tests", /\.(ts|mjs)$/),
  ];
  assert.ok(files.length > 10);
  const missing = files.filter((path) => {
    const head = read(path).split(/\r?\n/).slice(0, 5).join("\n");
    return !head.includes(COPYRIGHT) || !head.includes(SPDX);
  });
  assert.deepEqual(missing, []);
});

test("license_metadata", () => {
  const pkg = JSON.parse(read("package.json")) as { license?: string; author?: string };
  const tauri = JSON.parse(read("src-tauri/tauri.conf.json")) as { bundle: { copyright?: string; licenseFile?: string } };
  const cargo = read("src-tauri/Cargo.toml");
  assert.equal(pkg.license, "GPL-3.0-or-later");
  assert.equal(pkg.author, "Mr-Aurevo-X");
  assert.equal(tauri.bundle.copyright, COPYRIGHT);
  assert.equal(tauri.bundle.licenseFile, "../LICENSE");
  assert.match(cargo, /^authors = \["Mr-Aurevo-X"\]/m);
  assert.match(cargo, /^license = "GPL-3\.0-or-later"/m);
});

test("license_is_verbatim", (context) => {
  const reference = `${root}../../LICENSE`;
  if (!existsSync(reference)) return context.skip("LICENSE de ViewKit absent");
  assert.equal(read("LICENSE"), readFileSync(reference, "utf8"));
});

test("legal_texts_name_pluriview", () => {
  for (const file of ["TERMS.md", "PRIVACY.md", "TRADEMARK.md", "THIRD_PARTY_NOTICES.md", "SECURITY.md", "LICENSE.fr.md"]) {
    const text = read(file);
    assert.ok(text.includes("PluriView"), `${file} sans PluriView`);
    assert.ok(!/GamingView|Plurivue\b|jeu vidéo|video game|hardware price|prix du matériel/i.test(text), `${file} garde un reste de GamingView`);
  }
});
