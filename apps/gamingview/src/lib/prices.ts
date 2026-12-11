/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

export const PRICE_INDEXES = ["gpu", "cpu", "ddr5", "ddr4", "nvme", "hdd"] as const;

export type PriceIndexId = (typeof PRICE_INDEXES)[number];

export type PricePoint = {
  day: string;
  value: number;
  level: number | null;
  measured: number;
};

export type PriceSeries = Record<PriceIndexId, PricePoint[]>;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ROWS = 8000;

function emptySeries(): PriceSeries {
  return { gpu: [], cpu: [], ddr5: [], ddr4: [], nvme: [], hdd: [] };
}

function isIndex(value: string): value is PriceIndexId {
  return (PRICE_INDEXES as readonly string[]).includes(value);
}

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
      } else {
        quoted = !quoted;
      }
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

function numberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parsePriceCsv(csv: string): PriceSeries {
  const series = emptySeries();
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = lines[0]?.trim();
  if (header !== "index,name,unit,day,value,level,measured") return series;
  const seen = new Set<string>();
  for (const line of lines.slice(1, MAX_ROWS + 1)) {
    if (line.trim() === "") continue;
    const [index, , , day, rawValue, rawLevel, rawMeasured] = cells(line);
    if (!index || !isIndex(index) || !day || !DAY.test(day)) continue;
    const value = numberOrNull(rawValue ?? "");
    const level = numberOrNull(rawLevel ?? "");
    const measured = numberOrNull(rawMeasured ?? "");
    if (value === null || value <= 0 || (rawLevel?.trim() && level === null) || measured === null || measured < 0) continue;
    const key = `${index}|${day}`;
    if (seen.has(key)) continue;
    seen.add(key);
    series[index].push({ day, value, level, measured: Math.round(measured) });
  }
  for (const index of PRICE_INDEXES) {
    series[index].sort((left, right) => (left.day < right.day ? -1 : left.day > right.day ? 1 : 0));
  }
  return series;
}

export function shiftDay(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  if (!year || !month || !date) return day;
  const next = new Date(Date.UTC(year, month - 1, date));
  next.setUTCDate(next.getUTCDate() + delta);
  return next.toISOString().slice(0, 10);
}

export function sliceSeries(points: PricePoint[], range: "30" | "all"): PricePoint[] {
  if (range === "all" || points.length === 0) return points;
  const last = points[points.length - 1]?.day;
  if (!last) return points;
  const cutoff = shiftDay(last, -29);
  return points.filter((point) => point.day >= cutoff);
}

export function movePercent(points: PricePoint[], days: number): number | null {
  const last = points[points.length - 1];
  if (!last || points.length < 2) return null;
  const target = shiftDay(last.day, -days);
  let prior: PricePoint | null = null;
  for (const point of points) {
    if (point.day <= target) prior = point;
  }
  if (!prior || prior.day === last.day || prior.value === 0) return null;
  return ((last.value - prior.value) / prior.value) * 100;
}

export function spanPercent(points: PricePoint[]): number | null {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last || first.day === last.day || first.value === 0) return null;
  return ((last.value - first.value) / first.value) * 100;
}
