/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { DeskId, OutletKind, UiLang } from "../lib/types";
import { en, fr, type MessageKey } from "./messages";

export type { MessageKey };

const DESK_KEY: Record<DeskId, MessageKey> = {
  gaming: "deskGaming",
  ia: "deskAi",
  informatique: "deskComputing",
  industrie: "deskIndustry",
};

const CATEGORY_KEY: Record<string, MessageKey> = {
  annonces: "catAnnonces",
  jeux: "catJeux",
  plateformes: "catPlateformes",
  studios: "catStudios",
  esport: "catEsport",
  culture: "catCulture",
  modeles: "catModeles",
  laboratoires: "catLaboratoires",
  outils: "catOutils",
  recherche: "catRecherche",
  regulation: "catRegulation",
  usages: "catUsages",
  systemes: "catSystemes",
  logiciels: "catLogiciels",
  securite: "catSecurite",
  cloud: "catCloud",
  developpement: "catDeveloppement",
  reseaux: "catReseaux",
  semiconducteurs: "catSemiconducteurs",
  processeurs: "catProcesseurs",
  graphismes: "catGraphismes",
  memoire: "catMemoire",
  peripheriques: "catPeripheriques",
  groupes: "catGroupes",
};

const KIND_KEY: Record<OutletKind, MessageKey> = {
  presse: "kindPress",
  officielle: "kindOfficial",
  laboratoire: "kindLab",
  specialiste: "kindSpecialist",
};

const SECTOR_KEY: Record<string, MessageKey> = {
  Composants: "sectorComponents",
  Fonderie: "sectorFoundry",
  Mémoire: "sectorMemory",
  Groupes: "sectorGroups",
  Jeu: "sectorGames",
  IA: "sectorAi",
  Réseaux: "sectorNetworks",
};

const GLOSSARY_DESK: Record<string, MessageKey> = {
  Industrie: "glossaryIndustry",
  IA: "glossaryAi",
  Gaming: "glossaryGaming",
  Informatique: "glossaryComputing",
};

const ERROR_KEY: Record<string, MessageKey> = {
  "Adresse refusée": "errRefused",
  "Délai dépassé": "errTimeout",
  "Flux injoignable": "errUnreachable",
  "Réponse trop lourde": "errHeavy",
  "Hors de l'application": "errOutside",
  "Réponse inattendue": "errUnexpected",
};

function fill(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));
}

export function t(ui: UiLang, key: MessageKey, vars?: Record<string, string | number>): string {
  switch (ui) {
    case "en":
      return fill(en[key], vars);
    case "fr":
      return fill(fr[key], vars);
    default: {
      const neverLang: never = ui;
      return neverLang;
    }
  }
}

export function deskLabel(id: DeskId, ui: UiLang): string {
  return t(ui, DESK_KEY[id]);
}

export function categoryLabel(id: string, ui: UiLang): string {
  const key = CATEGORY_KEY[id];
  return key ? t(ui, key) : id;
}

export function kindLabel(kind: OutletKind, ui: UiLang): string {
  return t(ui, KIND_KEY[kind]);
}

export function sectorLabel(sector: string, ui: UiLang): string {
  const key = SECTOR_KEY[sector];
  return key ? t(ui, key) : sector;
}

export function glossaryDesk(desk: string, ui: UiLang): string {
  const key = GLOSSARY_DESK[desk];
  return key ? t(ui, key) : desk;
}

export function sourceError(error: string, ui: UiLang): string {
  const key = ERROR_KEY[error];
  return key ? t(ui, key) : error;
}

export function noticeText(notice: string | null, ui: UiLang): string | null {
  if (!notice) return null;
  if (notice === "GamingView se lit dans sa fenêtre, sur cet ordinateur.") return t(ui, "noticeDesktop");
  if (notice === "Flux indisponibles. Dernière lecture conservée.") return t(ui, "noticeStale");
  if (notice === "Lecture impossible. Dernière copie conservée.") return t(ui, "noticeFailed");
  if (notice === "Aucune source n'a répondu.") return t(ui, "noticeEmpty");
  const silent = /^(\d+) sources? muettes? sur (\d+)\.$/.exec(notice);
  if (silent) {
    const n = Number(silent[1]);
    const total = silent[2] ?? "0";
    return t(ui, n > 1 ? "noticeSilentMany" : "noticeSilentOne", { n, total });
  }
  return notice;
}

export function localeOf(ui: UiLang): string {
  return ui === "en" ? "en-US" : "fr-FR";
}
