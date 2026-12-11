/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { PricePoint } from "./prices";

const QUALIFIERS = new Set(["ti", "super", "xt", "xtx", "gre", "x3d"]);

function cells(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else quoted = !quoted;
      continue;
    }
    if (char === "," && !quoted) {
      out.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  out.push(current);
  return out;
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function productMatches(product: string, model: string): boolean {
  const hay = tokens(product);
  const needle = tokens(model);
  if (needle.length === 0 || hay.length < needle.length) return false;
  for (let start = 0; start <= hay.length - needle.length; start += 1) {
    const same = needle.every((token, offset) => hay[start + offset] === token);
    if (!same) continue;
    const next = hay[start + needle.length] ?? "";
    if (QUALIFIERS.has(next) && !needle.includes(next)) continue;
    return true;
  }
  return false;
}

export function monthlyLows(files: string[], model: string): PricePoint[] {
  const byMonth = new Map<string, number>();
  for (const file of files) {
    const lines = file.replace(/^\uFEFF/, "").split(/\r?\n/);
    const header = cells(lines[0] ?? "");
    const product = header.indexOf("product");
    const price = header.indexOf("price_aud");
    const day = header.indexOf("observed_at");
    const condition = header.indexOf("condition");
    const counted = header.indexOf("counted");
    if (product < 0 || price < 0 || day < 0) continue;
    for (const line of lines.slice(1)) {
      if (line.trim() === "") continue;
      const row = cells(line);
      if (condition >= 0 && row[condition] !== "new") continue;
      if (counted >= 0 && row[counted] === "no") continue;
      if (!productMatches(row[product] ?? "", model)) continue;
      const observed = row[day] ?? "";
      const month = /^(\d{4}-\d{2})-\d{2}$/.exec(observed)?.[1];
      const amount = Number(row[price]);
      if (!month || !Number.isFinite(amount) || amount <= 0 || amount >= 100_000) continue;
      const previous = byMonth.get(month);
      if (previous === undefined || amount < previous) byMonth.set(month, amount);
    }
  }
  return [...byMonth.entries()]
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([month, value]) => ({ day: `${month}-01`, value, level: null, measured: 1 }));
}
