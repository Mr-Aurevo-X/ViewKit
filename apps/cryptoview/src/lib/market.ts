// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import type { UiLang } from "./types";

export type Coin = {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  rank: number | null;
  price: number | null;
  marketCap: number | null;
  volume: number | null;
  high24: number | null;
  low24: number | null;
  change1h: number | null;
  change24h: number | null;
  change7d: number | null;
  change30d: number | null;
  change1y: number | null;
  circulating: number | null;
  maxSupply: number | null;
  ath: number | null;
  athChange: number | null;
  athDate: string | null;
  spark: number[];
};

export type CoinSheet = {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  rank: number | null;
  description: string;
  descriptionLang: "fr" | "en" | null;
  categories: string[];
  algorithm: string | null;
  genesis: string | null;
  homepage: string | null;
  whitepaper: string | null;
  explorer: string | null;
  github: string | null;
  price: number | null;
  marketCap: number | null;
  fdv: number | null;
  volume: number | null;
  circulating: number | null;
  totalSupply: number | null;
  maxSupply: number | null;
  ath: number | null;
  athDate: string | null;
  athChange: number | null;
  atl: number | null;
  atlDate: string | null;
  change24h: number | null;
  change7d: number | null;
  change30d: number | null;
  change1y: number | null;
  sentimentUp: number | null;
  watchers: number | null;
};

export type ChartPoint = { t: number; v: number };

export type GlobalMarket = {
  marketCap: number | null;
  volume: number | null;
  btcDominance: number | null;
  ethDominance: number | null;
  change24h: number | null;
  coins: number | null;
};

export type FearGreed = { value: number; label: string; day: string };

type Json = Record<string, unknown>;

function obj(value: unknown): Json | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : null;
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** Montant strictement positif, sinon null : un 0 de CoinGecko veut souvent dire « inconnu ». */
function pos(value: unknown): number | null {
  const parsed = num(value);
  return parsed !== null && parsed > 0 ? parsed : null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function httpsUrl(value: unknown): string | null {
  const text = str(value);
  if (!text) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function eur(value: unknown): number | null {
  return pos(obj(value)?.eur);
}

function eurNum(value: unknown): number | null {
  return num(obj(value)?.eur);
}

export function parseMarket(json: unknown): Coin[] {
  if (!Array.isArray(json)) return [];
  const coins: Coin[] = [];
  for (const raw of json.slice(0, 250)) {
    const row = obj(raw);
    const id = str(row?.id);
    const name = str(row?.name);
    if (!row || !id || !name) continue;
    const spark = obj(row.sparkline_in_7d)?.price;
    coins.push({
      id,
      symbol: (str(row.symbol) ?? "").toUpperCase(),
      name,
      image: httpsUrl(row.image),
      rank: pos(row.market_cap_rank),
      price: pos(row.current_price),
      marketCap: pos(row.market_cap),
      volume: pos(row.total_volume),
      high24: pos(row.high_24h),
      low24: pos(row.low_24h),
      change1h: num(row.price_change_percentage_1h_in_currency),
      change24h: num(row.price_change_percentage_24h_in_currency ?? row.price_change_percentage_24h),
      change7d: num(row.price_change_percentage_7d_in_currency),
      change30d: num(row.price_change_percentage_30d_in_currency),
      change1y: num(row.price_change_percentage_1y_in_currency),
      circulating: pos(row.circulating_supply),
      maxSupply: pos(row.max_supply),
      ath: pos(row.ath),
      athChange: num(row.ath_change_percentage),
      athDate: str(row.ath_date),
      spark: Array.isArray(spark) ? spark.map(num).filter((value): value is number => value !== null) : [],
    });
  }
  return coins;
}

/** Texte brut à partir de la description HTML de CoinGecko, liens retirés, paragraphes gardés. */
export function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function firstUrl(value: unknown): string | null {
  if (!Array.isArray(value)) return httpsUrl(value);
  for (const item of value) {
    const url = httpsUrl(item);
    if (url) return url;
  }
  return null;
}

export function parseCoin(json: unknown, ui: UiLang): CoinSheet | null {
  const row = obj(json);
  const id = str(row?.id);
  const name = str(row?.name);
  if (!row || !id || !name) return null;
  const descriptions = obj(row.description);
  const fr = str(descriptions?.fr);
  const en = str(descriptions?.en);
  const preferred = ui === "fr" ? fr ?? en : en ?? fr;
  const descriptionLang = preferred === null ? null : preferred === fr ? "fr" : "en";
  const links = obj(row.links);
  const repos = obj(links?.repos_url);
  const data = obj(row.market_data);
  const categories = Array.isArray(row.categories)
    ? row.categories.filter((item): item is string => typeof item === "string" && item.trim() !== "").slice(0, 12)
    : [];
  return {
    id,
    symbol: (str(row.symbol) ?? "").toUpperCase(),
    name,
    image: httpsUrl(obj(row.image)?.large),
    rank: pos(row.market_cap_rank),
    description: preferred ? stripHtml(preferred) : "",
    descriptionLang,
    categories,
    algorithm: str(row.hashing_algorithm),
    genesis: str(row.genesis_date),
    homepage: firstUrl(links?.homepage),
    whitepaper: httpsUrl(links?.whitepaper),
    explorer: firstUrl(links?.blockchain_site),
    github: firstUrl(repos?.github),
    price: eur(data?.current_price),
    marketCap: eur(data?.market_cap),
    fdv: eur(data?.fully_diluted_valuation),
    volume: eur(data?.total_volume),
    circulating: pos(data?.circulating_supply),
    totalSupply: pos(data?.total_supply),
    maxSupply: pos(data?.max_supply),
    ath: eur(data?.ath),
    athDate: str(obj(data?.ath_date)?.eur),
    athChange: eurNum(data?.ath_change_percentage),
    atl: eur(data?.atl),
    atlDate: str(obj(data?.atl_date)?.eur),
    change24h: eurNum(data?.price_change_percentage_24h_in_currency),
    change7d: eurNum(data?.price_change_percentage_7d_in_currency),
    change30d: eurNum(data?.price_change_percentage_30d_in_currency),
    change1y: eurNum(data?.price_change_percentage_1y_in_currency),
    sentimentUp: num(row.sentiment_votes_up_percentage),
    watchers: pos(row.watchlist_portfolio_users),
  };
}

/** Plus grand horodatage qu'une date JavaScript accepte. */
export const MAX_DATE_MS = 8.64e15;

export function parseChart(json: unknown): ChartPoint[] {
  const prices = obj(json)?.prices;
  if (!Array.isArray(prices)) return [];
  const points: ChartPoint[] = [];
  for (const pair of prices) {
    if (!Array.isArray(pair)) continue;
    const t = num(pair[0]);
    const v = pos(pair[1]);
    // Au-delà de ±8,64e15 ms, une date JavaScript est invalide et toISOString() lève une exception.
    if (t !== null && v !== null && t >= 0 && t <= MAX_DATE_MS) points.push({ t, v });
  }
  return points.sort((left, right) => left.t - right.t);
}

export function parseGlobal(json: unknown): GlobalMarket | null {
  const data = obj(obj(json)?.data);
  if (!data) return null;
  const share = obj(data.market_cap_percentage);
  return {
    marketCap: eur(data.total_market_cap),
    volume: eur(data.total_volume),
    btcDominance: num(share?.btc),
    ethDominance: num(share?.eth),
    change24h: num(data.market_cap_change_percentage_24h_usd),
    coins: pos(data.active_cryptocurrencies),
  };
}

export function parseFearGreed(json: unknown): FearGreed[] {
  const data = obj(json)?.data;
  if (!Array.isArray(data)) return [];
  const out: FearGreed[] = [];
  for (const raw of data) {
    const row = obj(raw);
    const value = num(row?.value);
    const stamp = num(row?.timestamp);
    const label = str(row?.value_classification);
    if (value === null || stamp === null || !label || value < 0 || value > 100) continue;
    out.push({ value, label, day: new Date(stamp * 1000).toISOString().slice(0, 10) });
  }
  return out;
}

const FNG_FR: Record<string, string> = {
  "Extreme Fear": "Peur extrême",
  Fear: "Peur",
  Neutral: "Neutre",
  Greed: "Avidité",
  "Extreme Greed": "Avidité extrême",
};

export function fearGreedLabel(label: string, ui: UiLang): string {
  return ui === "fr" ? FNG_FR[label] ?? label : label;
}

function locale(ui: UiLang): string {
  return ui === "en" ? "en-US" : "fr-FR";
}

/** Prix en euros avec assez de décimales pour les très petites valeurs. */
export function formatEur(value: number | null, ui: UiLang): string {
  if (value === null) return "—";
  const digits = value >= 1000 ? 0 : value >= 1 ? 2 : value >= 0.01 ? 4 : value >= 0.0001 ? 6 : 8;
  return new Intl.NumberFormat(locale(ui), {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Grands montants abrégés : 1,23 Bn €, 456 M €. */
export function formatBig(value: number | null, ui: UiLang, currency = true): string {
  if (value === null) return "—";
  const units: [number, string, string][] = [
    [1e12, " Bn", " T"],
    [1e9, " Md", " B"],
    [1e6, " M", " M"],
    [1e3, " k", " k"],
  ];
  for (const [size, fr, en] of units) {
    if (Math.abs(value) >= size) {
      const short = (value / size).toLocaleString(locale(ui), { maximumFractionDigits: value / size >= 100 ? 0 : 2 });
      return `${short}${ui === "fr" ? fr : en}${currency ? " €" : ""}`;
    }
  }
  return `${Math.round(value).toLocaleString(locale(ui))}${currency ? " €" : ""}`;
}

export function formatSupply(value: number | null, symbol: string, ui: UiLang): string {
  if (value === null) return "—";
  return `${formatBig(value, ui, false)} ${symbol}`;
}

export function formatPct(value: number | null, ui: UiLang): string {
  if (value === null) return "—";
  const abs = Math.abs(value).toLocaleString(locale(ui), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (value > 0.05) return `+${abs} %`;
  if (value < -0.05) return `−${abs} %`;
  return `${abs} %`;
}

export function moveClass(value: number | null): string {
  if (value === null || Math.abs(value) <= 0.05) return "move";
  return value > 0 ? "move up" : "move down";
}

export type Point = { tone: "plus" | "minus"; key: string; vars?: Record<string, string | number> };

/**
 * Repères et points de vigilance, déduits des seules données CoinGecko.
 * Chaque règle cite un chiffre de la fiche ; rien n'est une opinion.
 */
export function sheetPoints(sheet: CoinSheet, ui: UiLang, now = Date.now()): Point[] {
  const points: Point[] = [];
  const lower = sheet.categories.map((category) => category.toLowerCase());
  const stable = lower.some((category) => category.includes("stablecoin"));
  if (sheet.rank !== null && sheet.rank <= 10) points.push({ tone: "plus", key: "ptTop", vars: { rank: sheet.rank } });
  if (sheet.genesis) {
    const years = Math.floor((now - Date.parse(sheet.genesis)) / (365.25 * 24 * 3600 * 1000));
    if (years >= 5) points.push({ tone: "plus", key: "ptAge", vars: { years } });
  }
  if (sheet.maxSupply !== null) {
    points.push({ tone: "plus", key: "ptCapped", vars: { supply: formatSupply(sheet.maxSupply, sheet.symbol, ui) } });
    if (sheet.circulating !== null) {
      const share = Math.round((sheet.circulating / sheet.maxSupply) * 100);
      if (share >= 80) points.push({ tone: "plus", key: "ptIssued", vars: { share } });
    }
  } else if (!stable) {
    points.push({ tone: "minus", key: "ptUncapped" });
  }
  if (sheet.algorithm) points.push({ tone: "plus", key: "ptAlgo", vars: { algo: sheet.algorithm } });
  if (sheet.github) points.push({ tone: "plus", key: "ptOpen" });
  if (sheet.volume !== null && sheet.marketCap !== null) {
    const turnover = (sheet.volume / sheet.marketCap) * 100;
    if (turnover >= 3) points.push({ tone: "plus", key: "ptLiquid", vars: { pct: formatPct(turnover, ui).replace("+", "") } });
    if (turnover < 0.5) points.push({ tone: "minus", key: "ptIlliquid", vars: { pct: formatPct(turnover, ui).replace("+", "") } });
  }
  if (sheet.fdv !== null && sheet.marketCap !== null && sheet.fdv > sheet.marketCap * 1.3) {
    const pending = Math.round((1 - sheet.marketCap / sheet.fdv) * 100);
    points.push({ tone: "minus", key: "ptUnlock", vars: { pct: pending } });
  }
  if (!stable && sheet.athChange !== null && sheet.athChange <= -50) {
    points.push({ tone: "minus", key: "ptFarAth", vars: { pct: formatPct(sheet.athChange, ui) } });
  }
  if (!stable && sheet.change1y !== null && sheet.change1y <= -40) {
    points.push({ tone: "minus", key: "ptYear", vars: { pct: formatPct(sheet.change1y, ui) } });
  }
  if (stable) points.push({ tone: "minus", key: "ptStable" });
  return points;
}
