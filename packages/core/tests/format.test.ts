// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TIME_ZONE,
  NO_DATE,
  dayKey,
  formatDate,
  formatDay,
  formatEditionHeadline,
  formatMoment,
  languageLabel,
  parseDate,
  withinDays,
} from "../src/format.ts";

const NOW = Date.parse("2026-12-10T12:00:00Z");
const HOUR = 60 * 60 * 1000;
const iso = (offsetMs: number) => new Date(NOW + offsetMs).toISOString();
/** Intl insère des espaces insécables (U+00A0, U+202F) : on les ramène à des espaces simples. */
const plain = (text: string) => text.replace(/[  ]/g, " ");

// Locales des View : PluriView fr-BE / en-GB / nl-BE ; CryptoView et GamingView fr-FR / en-US.

// --- withinDays (identique dans les trois View) ---

test("withinDays accepte une date dans la fenêtre, bornes comprises", () => {
  assert.equal(withinDays(iso(-HOUR), 3, NOW), true);
  assert.equal(withinDays(iso(-3 * 24 * HOUR), 3, NOW), true);
  assert.equal(withinDays(iso(0), 3, NOW), true);
});

test("withinDays refuse une date trop ancienne", () => {
  assert.equal(withinDays(iso(-3 * 24 * HOUR - 1), 3, NOW), false);
  assert.equal(withinDays(iso(-10 * 24 * HOUR), 7, NOW), false);
  assert.equal(withinDays(iso(-10 * 24 * HOUR), 14, NOW), true);
});

test("withinDays tolère moins de 6 h d'avance, pas plus", () => {
  assert.equal(withinDays(iso(5 * HOUR), 3, NOW), true);
  assert.equal(withinDays(iso(6 * HOUR - 1), 3, NOW), true);
  assert.equal(withinDays(iso(6 * HOUR), 3, NOW), false);
  assert.equal(withinDays(iso(48 * HOUR), 3, NOW), false);
});

test("withinDays refuse une date illisible", () => {
  assert.equal(withinDays("", 3, NOW), false);
  assert.equal(withinDays("pas une date", 3, NOW), false);
});

// --- parseDate (repris de PluriView, tests/reader.test.ts) ---

test("parseDate : sans fuseau, c'est une heure de Bruxelles (repris de PluriView)", () => {
  assert.equal(DEFAULT_TIME_ZONE, "Europe/Brussels");
  assert.equal(parseDate("2026-12-09T10:00:00"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("2026-07-01T10:00:00"), "2026-07-01T08:00:00.000Z");
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00 CET"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("Wed, 01 Jul 2026 10:00:00 CEST"), "2026-07-01T08:00:00.000Z");
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00 +0000"), "2026-12-09T10:00:00.000Z");
  assert.equal(parseDate("2026-12-09T10:00:00Z"), "2026-12-09T10:00:00.000Z");
  assert.equal(parseDate("pas une date"), null);
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("09 Jul 2026 10:00"), "2026-07-09T08:00:00.000Z");
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00 cet"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("Wed, 09 Dec 2026 10:00:00 MET"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("Wed, 01 Jul 2026 10:00:00 MEST"), "2026-07-01T08:00:00.000Z");
});

test("parseDate : cas limites", () => {
  assert.equal(parseDate(""), null);
  assert.equal(parseDate("   "), null);
  assert.equal(parseDate("2026-12-09"), "2026-12-08T23:00:00.000Z");
  assert.equal(parseDate("2026-12-09 10:00"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("2026-12-09T10:00:00.123"), "2026-12-09T09:00:00.000Z");
  assert.equal(parseDate("09 Foo 2026 10:00"), null);
});

test("parseDate : passage à l'heure d'été et d'hiver à Bruxelles", () => {
  // 29 mars 2026 : 02:00 → 03:00 ; 25 octobre 2026 : 03:00 → 02:00.
  assert.equal(parseDate("2026-03-29T01:30:00"), "2026-03-29T00:30:00.000Z");
  assert.equal(parseDate("2026-03-29T04:00:00"), "2026-03-29T02:00:00.000Z");
  assert.equal(parseDate("2026-10-25T01:00:00"), "2026-10-24T23:00:00.000Z");
  assert.equal(parseDate("2026-10-25T04:00:00"), "2026-10-25T03:00:00.000Z");
});

test("parseDate : le fuseau se règle", () => {
  assert.equal(parseDate("2026-12-09T10:00:00", "UTC"), "2026-12-09T10:00:00.000Z");
  assert.equal(parseDate("2026-12-09T10:00:00", "America/New_York"), "2026-12-09T15:00:00.000Z");
  assert.equal(parseDate("2026-12-09T10:00:00Z", "America/New_York"), "2026-12-09T10:00:00.000Z");
});

// --- formatEditionHeadline (repris des trois View, tests/edition.test.ts) ---

const FIRST = new Date("2026-12-01T12:00:00Z");
const LATER = new Date("2026-12-02T12:00:00Z");

test("titre daté, PluriView (fr-BE, en-GB, nl-BE) : « 1er » en français seulement", () => {
  assert.equal(formatEditionHeadline("Belgique", "fr-BE", FIRST), "Belgique, mardi 1er décembre 2026");
  assert.equal(formatEditionHeadline("Belgique", "fr-BE", LATER), "Belgique, mercredi 2 décembre 2026");
  assert.equal(formatEditionHeadline("Belgium", "en-GB", FIRST), "Belgium, Tuesday 1 December 2026");
  assert.equal(formatEditionHeadline("België", "nl-BE", FIRST), "België, dinsdag 1 december 2026");
});

test("titre daté, CryptoView et GamingView (fr-FR, en-US)", () => {
  assert.equal(formatEditionHeadline("Jeu vidéo", "fr-FR", FIRST), "Jeu vidéo, mardi 1er décembre 2026");
  assert.equal(formatEditionHeadline("Jeu vidéo", "fr-FR", LATER), "Jeu vidéo, mercredi 2 décembre 2026");
  assert.equal(formatEditionHeadline("Video games", "en-US", FIRST), "Video games, Tuesday December 1, 2026");
});

test("titre daté : le jour suit le fuseau, pas l'heure UTC", () => {
  const lateNight = new Date("2026-11-30T23:30:00Z"); // déjà le 1er décembre à Bruxelles
  assert.equal(formatEditionHeadline("Belgique", "fr-BE", lateNight), "Belgique, mardi 1er décembre 2026");
  assert.equal(formatEditionHeadline("Belgique", "fr-BE", lateNight, "UTC"), "Belgique, lundi 30 novembre 2026");
  assert.equal(formatEditionHeadline("Belgique", "fr", FIRST), "Belgique, mardi 1er décembre 2026");
});

// --- formatMoment, formatDay, formatDate, dayKey ---

const MOMENT = "2026-12-01T09:05:00Z"; // 10:05 à Bruxelles

test("formatMoment : jour et heure de Bruxelles selon la locale", () => {
  assert.equal(plain(formatMoment(MOMENT, "fr-BE")), "1 déc., 10:05");
  assert.equal(plain(formatMoment(MOMENT, "fr-FR")), "1 déc., 10:05");
  assert.equal(plain(formatMoment(MOMENT, "en-GB")), "1 Dec, 10:05");
  assert.equal(plain(formatMoment(MOMENT, "en-US")), "Dec 1, 10:05 AM");
  assert.equal(plain(formatMoment(MOMENT, "nl-BE")), "1 dec, 10:05");
  assert.equal(plain(formatMoment(MOMENT, "fr-BE", "UTC")), "1 déc., 09:05");
  assert.equal(formatMoment("pas une date", "fr-BE"), NO_DATE);
});

test("formatDay : jour complet sans l'année", () => {
  assert.equal(formatDay(MOMENT, "fr-FR"), "mardi 1 décembre");
  assert.equal(formatDay(MOMENT, "en-US"), "Tuesday, December 1");
  assert.equal(formatDay(MOMENT, "nl-BE"), "dinsdag 1 december");
  assert.equal(formatDay("", "fr-FR"), NO_DATE);
});

test("formatDate : date courte, avec ou sans l'année (repris de CryptoView)", () => {
  assert.equal(plain(formatDate("2021-11-03T12:00:00Z", "fr-FR")), "3 nov. 2021");
  assert.equal(plain(formatDate("2021-11-03T12:00:00Z", "fr-FR", false)), "3 nov.");
  assert.equal(plain(formatDate("2021-11-03T12:00:00Z", "en-US")), "Nov 3, 2021");
  assert.equal(formatDate("pas une date", "fr-FR"), NO_DATE);
});

test("dayKey : AAAA-MM-JJ dans le fuseau de Bruxelles", () => {
  assert.equal(dayKey(MOMENT), "2026-12-01");
  assert.equal(dayKey("2026-11-30T23:30:00Z"), "2026-12-01");
  assert.equal(dayKey("2026-11-30T23:30:00Z", "UTC"), "2026-11-30");
  assert.equal(dayKey("pas une date"), "");
});

test("languageLabel : code en capitales, pour toute langue", () => {
  for (const code of ["fr", "en", "de", "nl", "lb"]) assert.equal(languageLabel(code), code.toUpperCase());
});
