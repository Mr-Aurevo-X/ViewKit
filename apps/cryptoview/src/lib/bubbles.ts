// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import type { Coin } from "./market";

export type BubblePeriod = "1h" | "24h" | "7d" | "30d";
export type BubbleSize = "move" | "cap";

export type Bubble = {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  change: number | null;
  x: number;
  y: number;
  r: number;
};

export const BUBBLE_W = 1000;
export const BUBBLE_H = 620;

export function changeFor(coin: Coin, period: BubblePeriod): number | null {
  switch (period) {
    case "1h":
      return coin.change1h;
    case "24h":
      return coin.change24h;
    case "7d":
      return coin.change7d;
    case "30d":
      return coin.change30d;
    default: {
      const never: never = period;
      return never;
    }
  }
}

/**
 * Place les bulles sans chevauchement : rayon selon la variation (ou la capitalisation),
 * départ en spirale des plus grosses au centre, puis relâchement des collisions.
 * Déterministe : mêmes données, même dessin.
 */
export function layoutBubbles(coins: Coin[], period: BubblePeriod, size: BubbleSize, width = BUBBLE_W, height = BUBBLE_H): Bubble[] {
  const rows = coins
    .map((coin) => ({ coin, change: changeFor(coin, period) }))
    .filter((row) => (size === "cap" ? row.coin.marketCap !== null : row.change !== null));
  if (rows.length === 0) return [];

  const weights = rows.map((row) => (size === "cap" ? Math.sqrt(row.coin.marketCap ?? 0) : Math.sqrt(Math.abs(row.change ?? 0) + 0.15)));
  const total = weights.reduce((sum, weight) => sum + weight * weight, 0) || 1;
  // Les bulles couvrent environ 42 % de la surface.
  const scale = Math.sqrt((width * height * 0.42) / (Math.PI * total));
  const maxR = Math.min(width, height) * 0.2;

  const bubbles: Bubble[] = rows
    .map((row, index) => ({
      id: row.coin.id,
      symbol: row.coin.symbol,
      name: row.coin.name,
      image: row.coin.image,
      change: row.change,
      x: 0,
      y: 0,
      r: Math.max(12, Math.min(maxR, (weights[index] ?? 0) * scale)),
    }))
    .sort((left, right) => right.r - left.r || left.id.localeCompare(right.id));

  const cx = width / 2;
  const cy = height / 2;
  bubbles.forEach((bubble, index) => {
    const angle = index * 2.39996; // angle d'or
    const distance = Math.sqrt(index) * 34;
    bubble.x = cx + Math.cos(angle) * distance * (width / height);
    bubble.y = cy + Math.sin(angle) * distance;
  });

  for (let step = 0; step < 400; step += 1) {
    for (let i = 0; i < bubbles.length; i += 1) {
      const a = bubbles[i];
      if (!a) continue;
      for (let j = i + 1; j < bubbles.length; j += 1) {
        const b = bubbles[j];
        if (!b) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distance = Math.hypot(dx, dy);
        const min = a.r + b.r + 2;
        if (distance >= min) continue;
        if (distance < 0.01) {
          dx = 1;
          dy = 0;
          distance = 1;
        }
        const push = (min - distance) / 2;
        const ux = dx / distance;
        const uy = dy / distance;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
      }
    }
    for (const bubble of bubbles) {
      bubble.x += (cx - bubble.x) * (step < 300 ? 0.005 : 0);
      bubble.y += (cy - bubble.y) * (step < 300 ? 0.016 : 0);
      bubble.x = Math.max(bubble.r, Math.min(width - bubble.r, bubble.x));
      bubble.y = Math.max(bubble.r, Math.min(height - bubble.r, bubble.y));
    }
  }
  return bubbles;
}

/** Couleur d'une bulle : vert en hausse, rouge en baisse, plus soutenue avec l'ampleur. */
export function bubbleTone(change: number | null, period: BubblePeriod): { hue: number; strength: number } {
  if (change === null) return { hue: 220, strength: 0 };
  const full = period === "1h" ? 3 : period === "24h" ? 10 : period === "7d" ? 20 : 40;
  return { hue: change >= 0 ? 145 : 355, strength: Math.min(1, Math.abs(change) / full) };
}
