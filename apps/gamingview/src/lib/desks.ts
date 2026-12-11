/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { DeskId } from "./types";

export const DESKS: { id: DeskId; label: string; kicker: string; blurb: string }[] = [
  {
    id: "gaming",
    label: "Gaming",
    kicker: "Jeux",
    blurb: "Sorties, studios, plateformes et culture du jeu.",
  },
  {
    id: "ia",
    label: "IA",
    kicker: "Modèles",
    blurb: "Laboratoires, modèles, outils et régulation.",
  },
  {
    id: "informatique",
    label: "Informatique",
    kicker: "Machines",
    blurb: "Systèmes, logiciels, sécurité, cloud et développement.",
  },
  {
    id: "industrie",
    label: "Industrie",
    kicker: "Composants",
    blurb: "Fondeurs, cartes, mémoire et grands groupes.",
  },
];

export const CATEGORIES: Record<string, { desk: DeskId; label: string }> = {
  annonces: { desk: "gaming", label: "Annonces" },
  jeux: { desk: "gaming", label: "Jeux" },
  plateformes: { desk: "gaming", label: "Plateformes" },
  studios: { desk: "gaming", label: "Studios" },
  esport: { desk: "gaming", label: "Esport" },
  culture: { desk: "gaming", label: "Culture" },
  modeles: { desk: "ia", label: "Modèles" },
  laboratoires: { desk: "ia", label: "Laboratoires" },
  outils: { desk: "ia", label: "Outils" },
  recherche: { desk: "ia", label: "Recherche" },
  regulation: { desk: "ia", label: "Régulation" },
  usages: { desk: "ia", label: "Usages" },
  systemes: { desk: "informatique", label: "Systèmes" },
  logiciels: { desk: "informatique", label: "Logiciels" },
  securite: { desk: "informatique", label: "Sécurité" },
  cloud: { desk: "informatique", label: "Cloud" },
  developpement: { desk: "informatique", label: "Développement" },
  reseaux: { desk: "informatique", label: "Réseaux" },
  semiconducteurs: { desk: "industrie", label: "Semi-conducteurs" },
  processeurs: { desk: "industrie", label: "Processeurs" },
  graphismes: { desk: "industrie", label: "Cartes graphiques" },
  memoire: { desk: "industrie", label: "Mémoire" },
  peripheriques: { desk: "industrie", label: "Périphériques" },
  groupes: { desk: "industrie", label: "Grands groupes" },
};

export function deskLabel(id: DeskId): string {
  switch (id) {
    case "gaming":
      return "Gaming";
    case "ia":
      return "IA";
    case "informatique":
      return "Informatique";
    case "industrie":
      return "Industrie";
    default: {
      const neverDesk: never = id;
      return neverDesk;
    }
  }
}

export function categoryLabel(id: string): string {
  return CATEGORIES[id]?.label ?? id;
}

export function categoriesFor(desk: DeskId): { id: string; label: string }[] {
  return Object.entries(CATEGORIES)
    .filter(([, category]) => category.desk === desk)
    .map(([id, category]) => ({ id, label: category.label }));
}

const RETAG: { desk?: DeskId; category: string; pattern: RegExp }[] = [
  { desk: "gaming", category: "esport", pattern: /\b(esports?|e-sports?|lec|lcs|vct)\b/i },
  {
    desk: "ia",
    category: "regulation",
    pattern: /\b(ai act|artificial intelligence act|régulation de l'ia|regulation of ai)\b/i,
  },
  { desk: "industrie", category: "memoire", pattern: /\b(hbm\d?|gddr\d?|dram|nand)\b/i },
  { desk: "industrie", category: "semiconducteurs", pattern: /\b(tsmc|asml|foundry|fonderie|wafer)\b/i },
  { desk: "industrie", category: "processeurs", pattern: /\b(ryzen|xeon|epyc|core ultra|snapdragon)\b/i },
  { desk: "industrie", category: "graphismes", pattern: /\b(geforce|radeon|rtx\s?\d+)\b/i },
  {
    desk: "informatique",
    category: "securite",
    pattern: /\b(cve-\d|ransomware|zero-day|0-day|vulnérabilit[ée])\b/i,
  },
];

export function classify(desk: DeskId, category: string, text: string): { category: string; desks: DeskId[] } {
  const desks = new Set<DeskId>([desk]);
  let next = category;
  for (const rule of RETAG) {
    if (!rule.pattern.test(text)) continue;
    if (rule.desk) desks.add(rule.desk);
    if (!rule.desk || rule.desk === desk) next = rule.category;
  }
  return { category: next, desks: [...desks] };
}
