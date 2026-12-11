/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { localeOf, t, type MessageKey } from "@/i18n";
import { formatMoment } from "@/lib/format";
import { boardSeries, boardsFor, chainBoards, parseBoards, type BoardBrand, type BoardRow } from "@/lib/boards";
import { readModelPrices, readPriceHistory, readPrices, type PriceFile } from "@/lib/desktop";
import { monthlyLows } from "@/lib/history";
import {
  PRICE_INDEXES,
  movePercent,
  parsePriceCsv,
  sliceSeries,
  spanPercent,
  type PriceIndexId,
  type PricePoint,
} from "@/lib/prices";

const LABEL: Record<PriceIndexId, MessageKey> = {
  gpu: "priceGpu",
  cpu: "priceCpu",
  ddr5: "priceDdr5",
  ddr4: "priceDdr4",
  nvme: "priceNvme",
  hdd: "priceHdd",
};

function formatAmount(value: number, ui: "fr" | "en", digits: number): string {
  return value.toLocaleString(localeOf(ui), { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function formatMove(value: number | null, ui: "fr" | "en"): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const abs = formatAmount(Math.abs(value), ui, 1);
  if (value > 0.05) return `+${abs} %`;
  if (value < -0.05) return `−${abs} %`;
  return ui === "fr" ? "stable" : "flat";
}

function moveClass(value: number | null): string {
  if (value === null || Math.abs(value) <= 0.05) return "move";
  return value > 0 ? "move up" : "move down";
}

function formatDay(day: string, ui: "fr" | "en"): string {
  const date = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat(localeOf(ui), { timeZone: "UTC", day: "numeric", month: "short" }).format(date);
}

function Spark({ points }: { points: PricePoint[] }) {
  if (points.length < 2) return null;
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const coords = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 32 - ((value - min) / span) * 28;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  return (
    <svg className="spark" viewBox="0 0 100 36" aria-hidden="true">
      <polyline fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" points={coords} />
    </svg>
  );
}

const BRANDS: Record<"gpu" | "cpu", BoardBrand[]> = {
  gpu: ["nvidia", "amd", "intel"],
  cpu: ["amd", "intel"],
};

export function PricesView() {
  const { ui } = useI18n();
  const [range, setRange] = useState<"30" | "all">("30");
  const [file, setFile] = useState<PriceFile | null>(null);
  const [boards, setBoards] = useState<BoardRow[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [pick, setPick] = useState({ gpuBrand: "all", gpuModel: "", cpuBrand: "all", cpuModel: "" });
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load(force: boolean) {
    setLoading(true);
    setFailed(false);
    const [prices, models, older] = await Promise.allSettled([readPrices(force), readModelPrices(force), readPriceHistory(force)]);
    if (prices.status === "fulfilled" && prices.value) setFile(prices.value);
    else setFailed(true);
    if (models.status === "fulfilled") setBoards(parseBoards(models.value));
    if (older.status === "fulfilled") setHistory(older.value);
    setLoading(false);
  }

  useEffect(() => {
    void load(false);
  }, []);

  const series = file ? parsePriceCsv(file.csv) : null;
  const when = file ? formatMoment(file.fetchedAt, ui) : "";

  return (
    <section className="prices">
      <p className="lede">{t(ui, "pricesLede")}</p>
      <p className="note">{t(ui, "pricesSource")}</p>
      <div className="price-tools">
        <button type="button" aria-pressed={range === "30"} onClick={() => setRange("30")}>
          {t(ui, "pricesRange30")}
        </button>
        <button type="button" aria-pressed={range === "all"} onClick={() => setRange("all")}>
          {t(ui, "pricesRangeAll")}
        </button>
        <button type="button" onClick={() => void load(true)} disabled={loading}>
          {loading ? t(ui, "pricesReading") : t(ui, "pricesRefresh")}
        </button>
      </div>
      {file ? <p className="note">{t(ui, file.stale ? "pricesKept" : "pricesRead", { when })}</p> : null}
      {failed ? <p className={series ? "note" : "empty"}>{t(ui, "pricesFailed")}</p> : null}
      {loading && !series ? (
        <div className="price-grid" aria-hidden="true">
          <div className="panel-card"><div className="skeleton" /><div className="skeleton" /></div>
          <div className="panel-card"><div className="skeleton" /><div className="skeleton" /></div>
        </div>
      ) : null}
      {series ? (
        <div className="price-grid">
          {PRICE_INDEXES.map((id) => {
            const choice = id === "gpu" || id === "cpu" ? pick : null;
            const brand = choice ? (id === "gpu" ? pick.gpuBrand : pick.cpuBrand) : "all";
            const modelName = choice ? (id === "gpu" ? pick.gpuModel : pick.cpuModel) : "";
            const maker = brand === "nvidia" || brand === "amd" || brand === "intel" ? brand : "all";
            const list = id === "gpu" || id === "cpu" ? boardsFor(boards, id, maker) : [];
            const selected = list.find((row) => row.name === modelName) ?? null;
            const chained = choice && maker !== "all" && !selected ? chainBoards(list) : [];
            const brandSeries = chained.length > 1 ? chained : null;
            const base = series[id];
            const usSeries = selected ? boardSeries(selected) : null;
            const audSeries = selected ? monthlyLows(history, selected.name) : [];
            const audChart = Boolean(usSeries?.[0] && audSeries.length >= 2 && audSeries[0] && audSeries[0].day < usSeries[0].day);
            const focus = selected ? (audChart ? audSeries : usSeries ?? base) : brandSeries ?? base;
            const shown = sliceSeries(focus, selected || brandSeries ? "all" : range);
            const last = shown[shown.length - 1];
            const first = shown[0];
            if (!last || !first) return null;
            const week = audChart ? null : movePercent(focus, 7);
            const span = spanPercent(shown);
            const dollars = Boolean(selected && usSeries?.[usSeries.length - 1]);
            const unit = dollars
              ? "pricesModelUsd"
              : id === "ddr5" || id === "ddr4"
                ? "pricesPerGb"
                : id === "nvme" || id === "hdd"
                  ? "pricesPerTb"
                  : brandSeries
                    ? "pricesBrandIndex"
                    : "pricesIndex";
            const usValue = usSeries?.[usSeries.length - 1]?.value;
            const headline = dollars && usValue !== undefined
              ? formatAmount(usValue, ui, 2)
              : last.level !== null
                ? formatAmount(last.level, ui, 2)
                : formatAmount(last.value, ui, dollars || audChart ? 2 : 1);
            return (
              <article className="panel-card price-card" key={id}>
                <h3>{t(ui, LABEL[id])}</h3>
                {choice ? (
                  <>
                    <select
                      aria-label={t(ui, "pricesBrandAll")}
                      value={maker}
                      onChange={(event) => {
                        const next = event.target.value;
                        setPick((current) =>
                          id === "gpu"
                            ? { ...current, gpuBrand: next, gpuModel: "" }
                            : { ...current, cpuBrand: next, cpuModel: "" },
                        );
                      }}
                    >
                      <option value="all">{t(ui, "pricesBrandAll")}</option>
                      {(id === "gpu" ? BRANDS.gpu : BRANDS.cpu).map((item) => (
                        <option key={item} value={item}>
                          {item === "nvidia" ? "NVIDIA" : item === "amd" ? "AMD" : "Intel"}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={t(ui, "pricesModelAll")}
                      value={selected ? selected.name : ""}
                      onChange={(event) => {
                        const next = event.target.value;
                        setPick((current) => (id === "gpu" ? { ...current, gpuModel: next } : { ...current, cpuModel: next }));
                      }}
                    >
                      <option value="">{t(ui, "pricesModelAll")}</option>
                      {list.map((row) => (
                        <option key={`${row.source}-${row.name}`} value={row.name}>
                          {row.name}
                        </option>
                      ))}
                    </select>
                  </>
                ) : null}
                <p className="price-now">{dollars ? `${headline} $` : headline}</p>
                <p className="note">
                  {t(ui, unit, { brand: maker === "nvidia" ? "NVIDIA" : maker === "amd" ? "AMD" : maker === "intel" ? "Intel" : "" })}
                </p>
                {!dollars && !brandSeries && last.level !== null ? (
                  <p className="note">{t(ui, "pricesIndexValue", { value: formatAmount(last.value, ui, 1) })}</p>
                ) : null}
                {audChart ? <p className="note">{t(ui, "pricesAud")}</p> : null}
                <Spark points={shown} />
                <p className="note">
                  {formatDay(first.day, ui)} – {formatDay(last.day, ui)}
                </p>
                {audChart ? null : <p className={moveClass(week)}>{t(ui, "pricesWeek", { value: formatMove(week, ui) })}</p>}
                <p className={moveClass(span)}>{t(ui, "pricesSpan", { value: formatMove(span, ui) })}</p>
                {dollars ? <p className="note">{t(ui, "pricesPick")}</p> : <p className="note">{t(ui, "pricesMeasured", { count: last.measured })}</p>}
              </article>
            );
          })}
        </div>
      ) : null}
      {series && PRICE_INDEXES.every((id) => series[id].length === 0) ? <p className="empty">{t(ui, "pricesEmpty")}</p> : null}
      <p className="note">
        <a href="https://pricify.ai/indices" target="_blank" rel="noreferrer noopener">
          {t(ui, "pricesCredit")}
        </a>
      </p>
    </section>
  );
}
