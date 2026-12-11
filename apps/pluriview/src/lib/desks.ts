/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { DeskId } from "./types";

export const DESKS: { id: DeskId; label: string; kicker: string; blurb: string }[] = [
  { id: "be", label: "Belgique", kicker: "Fédéral et régions", blurb: "L'actualité nationale et régionale de Belgique." },
  { id: "fr", label: "France", kicker: "National et régions", blurb: "L'actualité nationale et régionale de France." },
  { id: "lu", label: "Luxembourg", kicker: "Grand-Duché", blurb: "L'actualité nationale du Luxembourg." },
  { id: "eu", label: "Europe", kicker: "Union européenne", blurb: "Les institutions et la législation de l'Union, pas la politique intérieure des États membres." },
  { id: "world", label: "Monde", kicker: "International", blurb: "Le reste du monde." },
];

export const DESK_IDS: DeskId[] = DESKS.map((desk) => desk.id);

export const CATEGORIES: Record<string, { label: string }> = {
  politique: { label: "Politique" },
  institutions: { label: "Institutions" },
  societe: { label: "Société" },
  economie: { label: "Économie" },
  justice: { label: "Justice" },
  international: { label: "International" },
};

export function deskLabel(id: DeskId): string {
  return DESKS.find((desk) => desk.id === id)?.label ?? id;
}

export function categoryLabel(id: string): string {
  return CATEGORIES[id]?.label ?? id;
}

/** Les rubriques sont les mêmes pour chaque bureau. */
export function categoriesFor(): { id: string; label: string }[] {
  return Object.entries(CATEGORIES).map(([id, category]) => ({ id, label: category.label }));
}
