// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Dates et libellés communs aux View.
 * Version commune à PluriView, CryptoView et GamingView (voir docs/MIGRATION.md).
 *
 * Les fonctions d'affichage prennent une locale BCP 47 (« fr-BE », « en-US »…) :
 * chaque View garde sa propre correspondance langue d'interface → locale.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Fuseau de référence des View. */
export const DEFAULT_TIME_ZONE = "Europe/Brussels";

/** Avance tolérée pour une date dans le futur (fuseaux mal déclarés par les flux). */
export const FUTURE_TOLERANCE_MS = 6 * HOUR;

/** Affiché à la place d'une date illisible. */
export const NO_DATE = "—";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function zoneOffsetMs(utc: number, timeZone: string): number {
  const name = new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(new Date(utc))
    .find((part) => part.type === "timeZoneName")?.value;
  const match = name?.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!match) return 0;
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3] ?? 0)) * 60 * 1000;
}

function wallClock(timeZone: string, y: number, month: number, d: number, h = "0", mi = "0", s = "0"): string | null {
  const wall = Date.UTC(y, month, d, Number(h), Number(mi), Number(s));
  let utc = wall - zoneOffsetMs(wall, timeZone);
  utc = wall - zoneOffsetMs(utc, timeZone);
  return Number.isNaN(utc) ? null : new Date(utc).toISOString();
}

function toDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Lit une date de flux et renvoie un ISO UTC, ou null.
 * Sans fuseau, c'est une heure locale de `timeZone` (Bruxelles par défaut).
 * CET/MET et CEST/MEST sont reconnus.
 */
export function parseDate(raw: string, timeZone = DEFAULT_TIME_ZONE): string | null {
  const text = raw.trim();
  if (!text) return null;
  const local = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/);
  if (local) {
    const [, y, mo, d, h, mi, s] = local;
    return wallClock(timeZone, Number(y), Number(mo) - 1, Number(d), h, mi, s);
  }
  // RFC 822 sans fuseau : « Wed, 09 Dec 2026 10:00:00 » ou « 09 Dec 2026 10:00 ».
  const rfc = text.match(/^(?:[A-Za-z]{3},\s*)?(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (rfc) {
    const [, d, monthName, y, h, mi, s] = rfc;
    const month = MONTHS.indexOf((monthName ?? "").toLowerCase());
    return month < 0 ? null : wallClock(timeZone, Number(y), month, Number(d), h, mi, s);
  }
  const zoned = text.replace(/\b(CEST|MEST)\b/i, "+0200").replace(/\b(CET|MET)\b/i, "+0100");
  const parsed = Date.parse(zoned);
  return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
}

/** Jour et heure : « 1 déc., 10:05 ». */
export function formatMoment(iso: string, locale: string, timeZone = DEFAULT_TIME_ZONE): string {
  const date = toDate(iso);
  if (!date) return NO_DATE;
  return new Intl.DateTimeFormat(locale, { timeZone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

/** Titre daté de l'édition : « Belgique, mardi 1er décembre 2026 ». « 1er » pour toute locale française. */
export function formatEditionHeadline(place: string, locale: string, now = new Date(), timeZone = DEFAULT_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" }).formatToParts(now);
  const weekday = parts.find((part) => part.type === "weekday")?.value ?? "";
  const day = Number(parts.find((part) => part.type === "day")?.value);
  let date = new Intl.DateTimeFormat(locale, { timeZone, day: "numeric", month: "long", year: "numeric" }).format(now);
  if (isFrench(locale) && day === 1) date = date.replace(/^1(?=\s)/, "1er");
  return `${place}, ${weekday} ${date}`;
}

/** Jour complet sans l'année : « mardi 1 décembre ». */
export function formatDay(iso: string, locale: string, timeZone = DEFAULT_TIME_ZONE): string {
  const date = toDate(iso);
  if (!date) return NO_DATE;
  return new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", day: "numeric", month: "long" }).format(date);
}

/** Date courte : « 3 nov. 2021 », ou « 3 nov. » sans l'année. */
export function formatDate(iso: string, locale: string, withYear = true, timeZone = DEFAULT_TIME_ZONE): string {
  const date = toDate(iso);
  if (!date) return NO_DATE;
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(date);
}

/** Clé de jour « AAAA-MM-JJ » dans le fuseau, pour regrouper par jour. Chaîne vide si illisible. */
export function dayKey(iso: string, timeZone = DEFAULT_TIME_ZONE): string {
  const date = toDate(iso);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Code de langue d'un flux en capitales : « fr » → « FR ». */
export function languageLabel(language: string): string {
  return language.toUpperCase();
}

/**
 * Vrai si la date ISO tombe dans les `days` derniers jours avant `now`.
 * Une date future est acceptée jusqu'à 6 h d'avance, au-delà elle est refusée.
 * Une date illisible est refusée.
 */
export function withinDays(iso: string, days: number, now = Date.now()): boolean {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return false;
  return now - time <= days * DAY && time - now < FUTURE_TOLERANCE_MS;
}

function isFrench(locale: string): boolean {
  return /^fr(-|$)/i.test(locale);
}
