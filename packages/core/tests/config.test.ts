// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { test } from "node:test";
import assert from "node:assert/strict";
import { defineView, validateViewConfig } from "../src/config.ts";

const ok = {
  id: "pluriview",
  name: "PluriView",
  releasesRepo: "Mr-Aurevo-X/PluriView-Releases",
  defaultLocale: "fr",
} as const;

test("une configuration correcte passe", () => {
  assert.deepEqual(validateViewConfig(ok), []);
  assert.equal(defineView(ok).id, "pluriview");
});

test("une configuration incorrecte est refusée", () => {
  const bad = { ...ok, id: "Pluri View", releasesRepo: "pas-un-depot" };
  assert.equal(validateViewConfig(bad).length, 2);
  assert.throws(() => defineView(bad));
});
