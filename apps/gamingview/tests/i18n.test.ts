/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { noticeText, t } from "../src/i18n/index";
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

test("la langue de l'application revient au français si elle est inconnue", () => {
  assert.equal(loadSettings(JSON.stringify({ ui: "de" })).ui, "fr");
  assert.equal(loadSettings(JSON.stringify({ ui: "en" })).ui, "en");
});

test("chaque acteur et chaque terme du glossaire a un texte anglais", () => {
  for (const actor of ACTORS) assert.ok(ACTOR_BLURB_EN[actor.id], actor.id);
  for (const entry of GLOSSARY) assert.ok(GLOSSARY_EN[entry.id]?.definition, entry.id);
});
