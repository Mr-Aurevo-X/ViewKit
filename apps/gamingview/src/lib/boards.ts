/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { PricePoint } from "./prices";

export type BoardSource = "rtx" | "vga" | "cpu";
export type BoardBrand = "nvidia" | "amd" | "intel";

export type BoardPoint = { day: string; value: number };
export type BoardRow = { source: BoardSource; name: string; points: BoardPoint[] };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SOURCES: BoardSource[] = ["rtx", "vga", "cpu"];

function sourceOf(value: unknown): BoardSource | null {
  return typeof value === "string" && SOURCES.includes(value as BoardSource) ? (value as BoardSource) : null;
}

export function parseBoards(raw: unknown): BoardRow[] {
  if (!Array.isArray(raw)) return [];
  const rows: BoardRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as { source?: unknown; name?: unknown; points?: unknown };
    const source = sourceOf(row.source);
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!source || name.length === 0 || name.length > 80 || !Array.isArray(row.points)) continue;
    const points: BoardPoint[] = [];
    const seen = new Set<string>();
    for (const point of row.points) {
      if (!point || typeof point !== "object") continue;
      const day = (point as { day?: unknown }).day;
      const value = (point as { value?: unknown }).value;
      if (typeof day !== "string" || !DAY.test(day) || typeof value !== "number" || !Number.isFinite(value) || value <= 0) continue;
      if (seen.has(day)) continue;
      seen.add(day);
      points.push({ day, value });
    }
    points.sort((left, right) => (left.day < right.day ? -1 : left.day > right.day ? 1 : 0));
    if (points.length === 0) continue;
    rows.push({ source, name, points });
  }
  return rows;
}

export function boardBrand(row: BoardRow): BoardBrand | null {
  if (row.source === "rtx" && /^GeForce RTX (?:20|30|40|50)\d{2}\b/.test(row.name)) return "nvidia";
  if (row.source === "vga" && /^Radeon RX \d/.test(row.name)) return "amd";
  if (row.source === "vga" && /^Arc [AB]\d/.test(row.name)) return "intel";
  if (row.source === "cpu" && /^Ryzen [3-9] /.test(row.name)) return "amd";
  if (row.source === "cpu" && /^Core (?:i[3-9]|Ultra) /.test(row.name)) return "intel";
  return null;
}

export function boardsFor(rows: BoardRow[], source: "gpu" | "cpu", brand: BoardBrand | "all"): BoardRow[] {
  return rows
    .filter((row) => {
      const kind = row.source === "cpu" ? "cpu" : "gpu";
      const maker = boardBrand(row);
      if (kind !== source || maker === null) return false;
      return brand === "all" || maker === brand;
    })
    .sort((left, right) => modelRank(right.name) - modelRank(left.name) || (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
}

function modelRank(name: string): number {
  const match = /(\d{3,5})/.exec(name);
  return match ? Number(match[1]) : 0;
}

export function chainBoards(rows: BoardRow[]): PricePoint[] {
  const byDay = new Map<string, Map<string, number>>();
  for (const row of rows) {
    for (const point of row.points) {
      const day = byDay.get(point.day) ?? new Map<string, number>();
      day.set(`${row.source}|${row.name}`, point.value);
      byDay.set(point.day, day);
    }
  }
  const days = [...byDay.keys()].sort();
  const out: PricePoint[] = [];
  let index = 100;
  let previous: Map<string, number> | null = null;
  for (const day of days) {
    const current = byDay.get(day);
    if (!current) continue;
    if (previous) {
      const ratios: number[] = [];
      for (const [name, value] of current) {
        const before = previous.get(name);
        if (before && before > 0 && value > 0) ratios.push(value / before);
      }
      if (ratios.length > 0) {
        const mean = ratios.reduce((product, ratio) => product * ratio, 1) ** (1 / ratios.length);
        index *= mean;
      }
    }
    out.push({ day, value: index, level: null, measured: current.size });
    previous = current;
  }
  return out;
}

export function boardSeries(row: BoardRow): PricePoint[] {
  return row.points.map((point) => ({ day: point.day, value: point.value, level: null, measured: 1 }));
}
