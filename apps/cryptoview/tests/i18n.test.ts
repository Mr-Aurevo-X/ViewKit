// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { noticeText, sourceError, t } from "../src/i18n/index";
import { ACTOR_BLURB_EN, GLOSSARY_EN } from "../src/i18n/copy-en";
import { en, fr } from "../src/i18n/messages";
import { ACTORS } from "../src/lib/actors";
import { GLOSSARY } from "../src/lib/glossary";
import { loadSettings } from "../src/lib/settings";

test("les dictionnaires FR et EN ont les mêmes clés", () => {
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
});

test("une notice française s'affiche en anglais", () => {
  assert.equal(noticeText("2 sources muettes sur 40.", "en"), "2 silent sources out of 40.");
  assert.equal(noticeText("1 source muette sur 40.", "fr"), "1 source muette sur 40.");
  assert.equal(noticeText("Aucune source n'a répondu.", "en"), t("en", "noticeEmpty"));
});

test("chaque erreur du backend a un texte anglais", () => {
  const rust = readFileSync("src-tauri/src/lib.rs", "utf8");
  const errors = new Set([...rust.matchAll(/"([A-ZÀ-Ý][^"\\{]*)"\.to_string\(\)/g)].map((found) => found[1] ?? ""));
  assert.ok(errors.size > 15, `${errors.size} messages trouvés`);
  // L'enregistrement du réglage « mises à jour » est dans la bibliothèque commune.
  const platform = readFileSync("../../crates/viewkit-platform/src/lib.rs", "utf8");
  const start = platform.indexOf("pub fn write_suite_setting");
  const body = platform.slice(start, platform.indexOf("\n}", start));
  const saving = [...body.matchAll(/"([^"\\{]+)"\.to_string\(\)/g)].map((found) => found[1] ?? "");
  assert.ok(saving.length >= 3, `${saving.length} messages trouvés`);
  for (const error of saving) errors.add(error);
  const untranslated = [...errors].filter((error) => sourceError(error, "en") === error);
  assert.deepEqual(untranslated, []);
});

test("la langue de l'application revient au français si elle est inconnue", () => {
  assert.equal(loadSettings(JSON.stringify({ ui: "de" })).ui, "fr");
  assert.equal(loadSettings(JSON.stringify({ ui: "en" })).ui, "en");
});

test("chaque acteur et chaque terme du glossaire a un texte anglais", () => {
  for (const actor of ACTORS) assert.ok(ACTOR_BLURB_EN[actor.id], actor.id);
  for (const entry of GLOSSARY) assert.ok(GLOSSARY_EN[entry.id]?.definition, entry.id);
});
