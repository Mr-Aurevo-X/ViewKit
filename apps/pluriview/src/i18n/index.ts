/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { DeskId, FeedLanguage, OutletKind, UiLang } from "../lib/types";
import { en, fr, nl, type MessageKey } from "./messages";

export type { MessageKey };

const DICTIONARIES: Record<UiLang, Record<MessageKey, string>> = { fr, en, nl };

const DESK_KEY: Record<DeskId, MessageKey> = {
  be: "deskBe",
  fr: "deskFr",
  lu: "deskLu",
  eu: "deskEu",
  world: "deskWorld",
};

const EDITION_KEY: Record<DeskId | "une", MessageKey> = {
  une: "editionFront",
  be: "editionBe",
  fr: "editionFr",
  lu: "editionLu",
  eu: "editionEu",
  world: "editionWorld",
};

const CATEGORY_KEY: Record<string, MessageKey> = {
  politique: "catPolitique",
  institutions: "catInstitutions",
  societe: "catSociete",
  economie: "catEconomie",
  justice: "catJustice",
  international: "catInternational",
};

const KIND_KEY: Record<OutletKind, MessageKey> = {
  presse: "kindPress",
  officielle: "kindOfficial",
  specialiste: "kindSpecialist",
};

const LANGUAGE_KEY: Record<FeedLanguage, MessageKey> = {
  fr: "langFr",
  nl: "langNl",
  de: "langDe",
  en: "langEn",
  lb: "langLb",
};

const GLOSSARY_TOPIC: Record<string, MessageKey> = {
  politique: "glossaryPolitics",
  droit: "glossaryLaw",
  economie: "glossaryEconomy",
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
  return fill((DICTIONARIES[ui] ?? fr)[key], vars);
}

export function deskLabel(id: DeskId, ui: UiLang): string {
  return t(ui, DESK_KEY[id]);
}

export function editionLabel(id: DeskId | "une", ui: UiLang): string {
  return t(ui, EDITION_KEY[id]);
}

export function categoryLabel(id: string, ui: UiLang): string {
  const key = CATEGORY_KEY[id];
  return key ? t(ui, key) : id;
}

export function kindLabel(kind: OutletKind, ui: UiLang): string {
  return t(ui, KIND_KEY[kind]);
}

export function languageName(language: FeedLanguage, ui: UiLang): string {
  return t(ui, LANGUAGE_KEY[language]);
}

export function glossaryTopic(topic: string, ui: UiLang): string {
  const key = GLOSSARY_TOPIC[topic];
  return key ? t(ui, key) : topic;
}

export function sourceError(error: string, ui: UiLang): string {
  const key = ERROR_KEY[error];
  return key ? t(ui, key) : error;
}

export function noticeText(notice: string | null, ui: UiLang): string | null {
  if (!notice) return null;
  if (notice === "PluriView se lit dans sa fenêtre, sur cet ordinateur.") return t(ui, "noticeDesktop");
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
  if (ui === "en") return "en-GB";
  if (ui === "nl") return "nl-BE";
  return "fr-BE";
}
