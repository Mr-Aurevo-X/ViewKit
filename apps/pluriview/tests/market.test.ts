/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { FeedResponse } from "../src/lib/desktop";
import { INSTRUMENTS, MARKET_GROUPS, loadMarketsWith, parseEcbCsv, parseYahooChart, quotesFrom, visibleQuotes, type MarketDeps } from "../src/lib/markets";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/markets/${name}`, import.meta.url), "utf8");
const NOW = Date.parse("2026-12-09T19:00:00Z");
const BEL20_URL = "https://query1.finance.yahoo.com/v8/finance/chart/%5EBFX?range=1d&interval=1d";

test("markets_are_stock_markets_not_crypto", () => {
  assert.deepEqual(
    INSTRUMENTS.map((entry) => entry.id),
    ["bel20", "aex", "cac40", "dax", "stoxx50", "sp500", "gold", "brent", "eur-usd", "eur-gbp", "eur-chf", "ecb-deposit", "ecb-refi"],
  );
  assert.ok(INSTRUMENTS.every((entry) => entry.source === "yahoo" || entry.source === "ecb"));
  assert.deepEqual(MARKET_GROUPS, ["indices", "commodities", "fx", "rates"]);
  assert.deepEqual([...new Set(INSTRUMENTS.map((entry) => entry.group))], MARKET_GROUPS);
});

test("yahoo_index_with_change_since_close", () => {
  const quote = parseYahooChart(fixture("yahoo-bel20.json"));
  assert.equal(quote?.id, "bel20");
  assert.equal(quote?.label, "BEL 20");
  assert.equal(quote?.unit, "pts");
  assert.equal(quote?.value, 6283.57);
  assert.ok(Math.abs((quote?.change ?? 0) - ((6283.57 / 6272.46 - 1) * 100)) < 1e-9);
  assert.equal(quote?.asOf, new Date(1796835902 * 1000).toISOString());
});

test("yahoo_unknown_or_broken_gives_nothing", () => {
  const other = fixture("yahoo-bel20.json").replace('"symbol":"^BFX"', '"symbol":"^XYZ"');
  assert.equal(parseYahooChart(other), null);
  assert.equal(parseYahooChart("<html>"), null);
  assert.equal(parseYahooChart('{"chart":{"result":null,"error":{"code":"Not Found"}}}'), null);
});

test("ecb_exchange_rate_with_change", () => {
  const quote = parseEcbCsv(fixture("ecb-exr.csv"), "eur-usd");
  assert.equal(quote?.value, 1.088);
  assert.equal(quote?.asOf, "2026-12-09");
  assert.ok(Math.abs((quote?.change ?? 0) - ((1.088 / 1.0846 - 1) * 100)) < 1e-9);
});

test("ecb_pound_rate", () => {
  const quote = parseEcbCsv(fixture("ecb-gbp.csv"), "eur-gbp");
  assert.equal(quote?.unit, "GBP");
  assert.equal(quote?.group, "fx");
  assert.ok((quote?.value ?? 0) > 0.5 && (quote?.value ?? 0) < 1.5);
});

test("ecb_rate_single_observation", () => {
  const quote = parseEcbCsv(fixture("ecb-dfr.csv"), "ecb-deposit");
  assert.equal(quote?.value, 2.5);
  assert.equal(quote?.unit, "%");
  assert.equal(quote?.change, null);
});

test("responses_are_routed_by_source", () => {
  const quotes = quotesFrom([
    { url: BEL20_URL, status: 200, body: fixture("yahoo-bel20.json"), error: null, ms: 5 },
    { url: "https://data-api.ecb.europa.eu/service/data/EXR/D.GBP.EUR.SP00.A?lastNObservations=2&format=csvdata", status: 200, body: fixture("ecb-gbp.csv"), error: null, ms: 5 },
  ]);
  assert.deepEqual(quotes.map((quote) => quote.id), ["bel20", "eur-gbp"]);
});

test("missing_quote_hidden", () => {
  const shown = visibleQuotes([parseYahooChart(fixture("yahoo-bel20.json"))!]);
  assert.deepEqual(shown.map((quote) => quote.id), ["bel20"]);
});

function deps(responses: () => Promise<FeedResponse[]>): MarketDeps {
  return { desktop: true, now: () => NOW, fetchMarkets: responses };
}

test("rate_limit_keeps_last_copy", async () => {
  const ok = await loadMarketsWith(deps(async () => [{ url: BEL20_URL, status: 200, body: fixture("yahoo-bel20.json"), error: null, ms: 5 }]), null);
  assert.equal(ok.stale, false);
  const limited = await loadMarketsWith(deps(async () => [{ url: BEL20_URL, status: 429, body: null, error: "HTTP 429", ms: 5 }]), ok);
  assert.equal(limited.stale, true);
  assert.equal(limited.quotes.find((quote) => quote.id === "bel20")?.value, 6283.57);
  assert.equal(limited.quotes.find((quote) => quote.id === "bel20")?.kept, true);
  assert.ok(!ok.quotes.some((quote) => quote.kept));
});
