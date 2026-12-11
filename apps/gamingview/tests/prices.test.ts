/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { movePercent, parsePriceCsv, sliceSeries, spanPercent } from "../src/lib/prices";
import { loadSettings } from "../src/lib/settings";

const CSV = [
  "index,name,unit,day,value,level,measured",
  "gpu,Graphics,,2026-10-01,100,,80",
  "gpu,Graphics,,2026-10-08,98,,81",
  'gpu,"Graphics, cards",,2026-11-01,96.5,,82',
  "cpu,Processors,,2026-10-01,100,,40",
  "ddr5,DDR5,$/GB,2026-10-01,100,17.03,600",
  "ddr5,DDR5,$/GB,2026-10-31,110,18.70,610",
  "mystery,Nope,,2026-10-01,100,,1",
  "gpu,Graphics,,2026-10-01,50,,1",
  "nvme,NVMe,$/TB,2026-11-01,bad,,10",
].join("\n");

test("le fichier de prix garde les six familles et ignore le reste", () => {
  const series = parsePriceCsv(CSV);
  assert.equal(series.gpu.length, 3);
  assert.equal(series.gpu[0]?.value, 100);
  assert.equal(series.gpu[2]?.value, 96.5);
  assert.equal(series.cpu.length, 1);
  assert.equal(series.ddr5[1]?.level, 18.7);
  assert.equal(series.hdd.length, 0);
  assert.equal(series.nvme.length, 0);
});

test("la variation se lit sur l'indice, pas sur un modèle", () => {
  const gpu = parsePriceCsv(CSV).gpu;
  assert.equal(sliceSeries(gpu, "30").length, 2);
  assert.equal(sliceSeries(gpu, "all").length, 3);
  const week = movePercent(gpu, 7);
  assert.ok(week !== null && week < 0);
  const span = spanPercent(gpu);
  assert.ok(span !== null && Math.abs(span + 3.5) < 0.0001);
});

test("un onglet prix inconnu ne remplace pas le journal", () => {
  assert.equal(loadSettings(JSON.stringify({ view: "prix" })).view, "prix");
  assert.equal(loadSettings(JSON.stringify({ view: "bourse" })).view, "journal");
});
