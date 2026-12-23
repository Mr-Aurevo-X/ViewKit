// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import type { DeskId, OutletKind, Stance, UiLang } from "../lib/types";
import { en, fr, type MessageKey } from "./messages";

export type { MessageKey };

const DESK_KEY: Record<DeskId, MessageKey> = {
  marches: "deskMarkets",
  bitcoin: "deskBitcoin",
  altcoins: "deskAltcoins",
  regulation: "deskRegulation",
  analyses: "deskAnalyses",
};

const CATEGORY_KEY: Record<string, MessageKey> = {
  marches: "catMarches",
  industrie: "catIndustrie",
  etf: "catEtf",
  securite: "catSecurite",
  bitcoin: "catBitcoin",
  minage: "catMinage",
  technique: "catTechnique",
  ethereum: "catEthereum",
  altcoins: "catAltcoins",
  defi: "catDefi",
  stablecoins: "catStablecoins",
  regulation: "catRegulation",
  "etats-unis": "catEtatsUnis",
  europe: "catEurope",
  justice: "catJustice",
  recherche: "catRecherche",
  "on-chain": "catOnChain",
  macro: "catMacro",
  flux: "catFlux",
  france: "catFrance",
  critique: "catCritique",
};

const STANCE_KEY: Record<Stance, MessageKey> = {
  fonds: "stanceFund",
  exchange: "stanceExchange",
  independant: "stanceIndependent",
  donnees: "stanceData",
  institution: "stanceInstitution",
  sceptique: "stanceSkeptic",
};

const KIND_KEY: Record<OutletKind, MessageKey> = {
  presse: "kindPress",
  officielle: "kindOfficial",
  laboratoire: "kindLab",
  specialiste: "kindSpecialist",
  analyse: "kindAnalysis",
};

const SECTOR_KEY: Record<string, MessageKey> = {
  Plateformes: "sectorExchanges",
  Finance: "sectorFinance",
  Émetteurs: "sectorIssuers",
  Protocoles: "sectorProtocols",
  Régulateurs: "sectorRegulators",
  Politique: "sectorPolitics",
};

const GLOSSARY_DESK: Record<string, MessageKey> = {
  Bases: "glossaryBasics",
  Technique: "glossaryTech",
  Marché: "glossaryMarket",
  Analyse: "glossaryAnalysis",
  Régulation: "glossaryRegulation",
};

const ERROR_KEY: Record<string, MessageKey> = {
  "Adresse refusée": "errRefused",
  "Délai dépassé": "errTimeout",
  "Flux injoignable": "errUnreachable",
  "Réponse trop lourde": "errHeavy",
  "Hors de l'application": "errOutside",
  "Réponse inattendue": "errUnexpected",
  "Source injoignable": "errSource",
  "Limite de requêtes atteinte": "errRateLimit",
  "GitHub injoignable": "errGithub",
  "Client indisponible": "errClient",
  "Réponse illisible": "errUnreadable",
  "Release inattendue": "errRelease",
  "Dossier local introuvable": "errFolder",
  "Dossier local inaccessible": "errFolderAccess",
  "Trop de flux": "errTooManyFeeds",
  "Trop de textes": "errTooManyTexts",
  "Identifiant refusé": "errIdRefused",
  "Demande refusée": "errRequestRefused",
  "user-settings.json illisible, non modifié": "errSettingsUnreadable",
  "Écriture impossible": "errWrite",
  "Cache trop lourd": "errCacheHeavy",
  "Cache inaccessible": "errCacheAccess",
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

export function stanceLabel(stance: Stance, ui: UiLang): string {
  return t(ui, STANCE_KEY[stance]);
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
  if (notice === "CryptoView se lit dans sa fenêtre, sur cet ordinateur.") return t(ui, "noticeDesktop");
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
