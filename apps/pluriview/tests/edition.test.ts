/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { formatEditionHeadline } from "../src/lib/format";

test("le titre daté écrit le premier du mois en 1er", () => {
  const first = new Date("2026-12-01T12:00:00Z");
  const later = new Date("2026-12-02T12:00:00Z");
  assert.equal(formatEditionHeadline("Belgique", "fr", first), "Belgique, mardi 1er décembre 2026");
  assert.equal(formatEditionHeadline("Belgique", "fr", later), "Belgique, mercredi 2 décembre 2026");
  assert.equal(formatEditionHeadline("Belgium", "en", first), "Belgium, Tuesday 1 December 2026");
  assert.equal(formatEditionHeadline("België", "nl", first), "België, dinsdag 1 december 2026");
});
