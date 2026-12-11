/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import test from "node:test";
import { monthlyLows, productMatches } from "../src/lib/history";

const CSV = [
  "product_id,brand,product,capacity,capacity_gb,condition,price_aud,observed_at,retailer,availability,counted,source_url",
  "1,NVIDIA,PNY GeForce RTX 4060 VERTO,8GB,8,new,449,2024-02-26,Mwave,,yes,",
  "2,NVIDIA,PNY GeForce RTX 4060 VERTO,8GB,8,new,420,2024-02-28,Mwave,,yes,",
  "3,NVIDIA,ASUS GeForce RTX 4060 Ti Dual,8GB,8,new,500,2024-03-02,Mwave,,yes,",
  "4,NVIDIA,Old GeForce RTX 3060,12GB,12,new,600,2022-02-01,Mwave,,yes,",
  "5,NVIDIA,Old GeForce RTX 3060,12GB,12,used,200,2022-03-01,Mwave,,yes,",
  "6,NVIDIA,Old GeForce RTX 3060,12GB,12,new,550,2026-11-01,Mwave,,yes,",
].join("\n");

test("une 4060 n'avale pas la version Ti", () => {
  assert.equal(productMatches("PNY GeForce RTX 4060 VERTO", "GeForce RTX 4060"), true);
  assert.equal(productMatches("ASUS GeForce RTX 4060 Ti Dual", "GeForce RTX 4060"), false);
  assert.equal(productMatches("ASUS GeForce RTX 4060 Ti Dual", "GeForce RTX 4060 Ti"), true);
  assert.equal(productMatches("Intel Core i5-14600KF", "Core i5-14600K"), false);
});

test("l'historique mensuel garde le plus bas du neuf", () => {
  const card = monthlyLows([CSV], "GeForce RTX 4060");
  assert.equal(card.length, 1);
  assert.equal(card[0]?.day, "2024-02-01");
  assert.equal(card[0]?.value, 420);
  const older = monthlyLows([CSV], "GeForce RTX 3060");
  assert.deepEqual(older.map((point) => point.day), ["2022-02-01", "2026-11-01"]);
  assert.equal(older[0]?.value, 600);
});
