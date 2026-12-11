// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

// Les dates sont mises en forme par @viewkit/core (fuseau Europe/Brussels).
// Ce module ne fait que passer de la langue de l'interface à sa locale (localeOf).
// Le libellé d'un type de média est dans i18n (kindLabel).

import * as core from "@viewkit/core";
import { localeOf } from "../i18n/index";
import type { UiLang } from "./types";

export { dayKey, languageLabel, withinDays } from "@viewkit/core";

export function formatMoment(iso: string, ui: UiLang = "fr"): string {
  return core.formatMoment(iso, localeOf(ui));
}

export function formatEditionHeadline(place: string, ui: UiLang = "fr", now = new Date()): string {
  return core.formatEditionHeadline(place, localeOf(ui), now);
}

export function formatDay(iso: string, ui: UiLang = "fr"): string {
  return core.formatDay(iso, localeOf(ui));
}

/** Date courte : « 3 nov. 2021 », ou « 3 nov. » sans l'année. */
export function formatDate(iso: string, ui: UiLang = "fr", withYear = true): string {
  return core.formatDate(iso, localeOf(ui), withYear);
}
