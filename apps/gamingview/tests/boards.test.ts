/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { boardBrand, boardsFor, chainBoards, parseBoards } from "../src/lib/boards";

const ROWS = [
  { source: "rtx", name: "GeForce RTX 5060", points: [{ day: "2026-10-18", value: 300 }, { day: "2026-10-25", value: 330 }] },
  { source: "rtx", name: "GeForce RTX 5080", points: [{ day: "2026-10-18", value: 1000 }, { day: "2026-10-25", value: 900 }] },
  { source: "rtx", name: "RTX A1000", points: [{ day: "2026-10-18", value: 400 }] },
  { source: "vga", name: "Radeon RX 9070 XT", points: [{ day: "2026-10-25", value: 700 }] },
  { source: "vga", name: "Arc B580", points: [{ day: "2026-10-25", value: 250 }] },
  { source: "vga", name: "Arc Pro B70", points: [{ day: "2026-10-25", value: 800 }] },
  { source: "cpu", name: "Ryzen 7 7800X3D", points: [{ day: "2026-10-25", value: 350 }] },
  { source: "cpu", name: "Core Ultra 7 265K", points: [{ day: "2026-10-25", value: 300 }] },
  { source: "cpu", name: "EPYC 4245P", points: [{ day: "2026-10-25", value: 500 }] },
];

test("seules les cartes et puces grand public ont une marque", () => {
  const rows = parseBoards(ROWS);
  assert.equal(boardBrand(rows[0]), "nvidia");
  assert.equal(boardBrand(rows[2]), null);
  assert.equal(boardBrand(rows[3]), "amd");
  assert.equal(boardBrand(rows[4]), "intel");
  assert.equal(boardBrand(rows[5]), null);
  assert.deepEqual(boardsFor(rows, "gpu", "nvidia").map((row) => row.name), ["GeForce RTX 5080", "GeForce RTX 5060"]);
  assert.deepEqual(boardsFor(rows, "cpu", "all").map((row) => row.name), ["Ryzen 7 7800X3D", "Core Ultra 7 265K"]);
});

test("l'indice d'une marque suit les mêmes modèles", () => {
  const nvidia = boardsFor(parseBoards(ROWS), "gpu", "nvidia");
  const chain = chainBoards(nvidia);
  assert.equal(chain[0]?.value, 100);
  const ratio = Math.sqrt((330 / 300) * (900 / 1000));
  assert.ok(chain[1] && Math.abs(chain[1].value - 100 * ratio) < 0.001);
  assert.equal(chain[1]?.measured, 2);
});
