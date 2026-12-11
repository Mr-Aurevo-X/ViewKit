/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { fetchMarkets, inDesktop, type FeedResponse } from "./desktop";

export type QuoteSource = "yahoo" | "ecb";

/** Rubriques de l'onglet, dans l'ordre d'affichage. */
export const MARKET_GROUPS = ["indices", "commodities", "fx", "rates"] as const;
export type MarketGroup = (typeof MARKET_GROUPS)[number];

export type Instrument = {
  id: string;
  label: string;
  unit: "pts" | "USD" | "GBP" | "CHF" | "%";
  source: QuoteSource;
  group: MarketGroup;
  /** Symbole Yahoo Finance, pour les instruments lus chez Yahoo. */
  symbol?: string;
};

export type Quote = Instrument & { value: number; change: number | null; asOf: string; kept?: boolean };

export type MarketPayload = { fetchedAt: string; stale: boolean; quotes: Quote[] };

/** Instruments prévus. Un instrument sans cours lu n'est jamais affiché. */
export const INSTRUMENTS: Instrument[] = [
  { id: "bel20", label: "BEL 20", unit: "pts", source: "yahoo", group: "indices", symbol: "^BFX" },
  { id: "aex", label: "AEX", unit: "pts", source: "yahoo", group: "indices", symbol: "^AEX" },
  { id: "cac40", label: "CAC 40", unit: "pts", source: "yahoo", group: "indices", symbol: "^FCHI" },
  { id: "dax", label: "DAX", unit: "pts", source: "yahoo", group: "indices", symbol: "^GDAXI" },
  { id: "stoxx50", label: "Euro Stoxx 50", unit: "pts", source: "yahoo", group: "indices", symbol: "^STOXX50E" },
  { id: "sp500", label: "S&P 500", unit: "pts", source: "yahoo", group: "indices", symbol: "^GSPC" },
  { id: "gold", label: "Or", unit: "USD", source: "yahoo", group: "commodities", symbol: "GC=F" },
  { id: "brent", label: "Brent", unit: "USD", source: "yahoo", group: "commodities", symbol: "BZ=F" },
  { id: "eur-usd", label: "EUR/USD", unit: "USD", source: "ecb", group: "fx" },
  { id: "eur-gbp", label: "EUR/GBP", unit: "GBP", source: "ecb", group: "fx" },
  { id: "eur-chf", label: "EUR/CHF", unit: "CHF", source: "ecb", group: "fx" },
  { id: "ecb-deposit", label: "BCE · facilité de dépôt", unit: "%", source: "ecb", group: "rates" },
  { id: "ecb-refi", label: "BCE · refinancement", unit: "%", source: "ecb", group: "rates" },
];

const ECB_SERIES: Record<string, string> = {
  "EXR/D.USD.EUR.SP00.A": "eur-usd",
  "EXR/D.GBP.EUR.SP00.A": "eur-gbp",
  "EXR/D.CHF.EUR.SP00.A": "eur-chf",
  "FM/D.U2.EUR.4F.KR.DFR.LEV": "ecb-deposit",
  "FM/D.U2.EUR.4F.KR.MRR_FR.LEV": "ecb-refi",
};

const TTL_MS = 2 * 60 * 1000;

function instrument(id: string): Instrument | undefined {
  return INSTRUMENTS.find((entry) => entry.id === id);
}

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

/** Dernier cours d'un graphique Yahoo Finance (v8/finance/chart). La variation compare à la clôture précédente. */
export function parseYahooChart(body: string): Quote | null {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return null;
  }
  const result = (data as { chart?: { result?: unknown } } | null)?.chart?.result;
  const meta = Array.isArray(result) ? (result[0] as { meta?: Record<string, unknown> } | undefined)?.meta : undefined;
  if (!meta) return null;
  const entry = INSTRUMENTS.find((item) => item.symbol !== undefined && item.symbol === meta.symbol);
  if (!entry || !finite(meta.regularMarketPrice)) return null;
  const previous = finite(meta.chartPreviousClose) ? meta.chartPreviousClose : finite(meta.previousClose) ? meta.previousClose : null;
  const change = previous ? (meta.regularMarketPrice / previous - 1) * 100 : null;
  const asOf = finite(meta.regularMarketTime) ? new Date(meta.regularMarketTime * 1000).toISOString() : "";
  return { ...entry, value: meta.regularMarketPrice, change, asOf };
}

function csvRow(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

/** Dernière observation d'une série BCE au format csvdata. La variation compare à l'observation précédente. */
export function parseEcbCsv(body: string, id: string): Quote | null {
  const meta = instrument(id);
  if (!meta) return null;
  const lines = body.split(/\r?\n/).filter((line) => line.trim());
  const header = csvRow(lines[0] ?? "");
  const timeAt = header.indexOf("TIME_PERIOD");
  const valueAt = header.indexOf("OBS_VALUE");
  if (timeAt < 0 || valueAt < 0) return null;
  const rows = lines
    .slice(1)
    .map(csvRow)
    .map((cells) => ({ day: cells[timeAt] ?? "", value: Number(cells[valueAt]) }))
    .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.day) && Number.isFinite(row.value))
    .sort((left, right) => left.day.localeCompare(right.day));
  const last = rows[rows.length - 1];
  if (!last) return null;
  const previous = rows[rows.length - 2];
  const change = previous && previous.value !== 0 ? (last.value / previous.value - 1) * 100 : null;
  return { ...meta, value: last.value, change, asOf: last.day };
}

function seriesOf(url: string): string | null {
  const match = url.match(/\/service\/data\/([^?]+)/);
  return match?.[1] ?? null;
}

export function quotesFrom(responses: FeedResponse[]): Quote[] {
  const quotes: Quote[] = [];
  for (const response of responses) {
    if (response.error || response.body == null) continue;
    if (response.url.startsWith("https://query1.finance.yahoo.com/")) {
      const quote = parseYahooChart(response.body);
      if (quote) quotes.push(quote);
      continue;
    }
    const series = seriesOf(response.url);
    const id = series ? ECB_SERIES[series] : undefined;
    const quote = id ? parseEcbCsv(response.body, id) : null;
    if (quote) quotes.push(quote);
  }
  return quotes;
}

/** Ordre de INSTRUMENTS, seulement ce qui a un cours. */
export function visibleQuotes(quotes: Quote[]): Quote[] {
  return INSTRUMENTS.flatMap((entry) => quotes.filter((quote) => quote.id === entry.id));
}

export type MarketDeps = {
  desktop: boolean;
  now: () => number;
  fetchMarkets: () => Promise<FeedResponse[]>;
};

/** Lit les cours. Si une source échoue (limite 429, panne), son dernier cours connu reste, marqué. */
export async function loadMarketsWith(deps: MarketDeps, previous: MarketPayload | null): Promise<MarketPayload> {
  const now = new Date(deps.now()).toISOString();
  if (!deps.desktop) return { fetchedAt: now, stale: true, quotes: previous?.quotes ?? [] };
  let fresh: Quote[] = [];
  try {
    fresh = quotesFrom(await deps.fetchMarkets());
  } catch {
    fresh = [];
  }
  const kept = (previous?.quotes ?? [])
    .filter((old) => !fresh.some((quote) => quote.id === old.id))
    .map((old) => ({ ...old, kept: true }));
  return { fetchedAt: now, stale: kept.length > 0 || fresh.length === 0, quotes: visibleQuotes([...fresh, ...kept]) };
}

let memory: MarketPayload | null = null;

export async function loadMarkets(force = false): Promise<MarketPayload> {
  if (!force && memory && Date.now() - Date.parse(memory.fetchedAt) < TTL_MS) return memory;
  memory = await loadMarketsWith({ desktop: inDesktop(), now: Date.now, fetchMarkets }, memory);
  return memory;
}
