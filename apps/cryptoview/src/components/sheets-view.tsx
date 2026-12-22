// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/components/i18n-provider";
import { sourceError, t, type MessageKey } from "@/i18n";
import { inDesktop, readChart, readCoin, readMarket } from "@/lib/desktop";
import { formatDate, formatMoment } from "@/lib/format";
import {
  formatBig,
  formatEur,
  formatPct,
  formatSupply,
  moveClass,
  parseChart,
  parseCoin,
  parseMarket,
  sheetPoints,
  type ChartPoint,
  type Coin,
  type CoinSheet,
} from "@/lib/market";
import type { Story } from "@/lib/types";
import { CoinLogo } from "./markets-view";

type Range = 1 | 7 | 30 | 365;
const RANGES: { days: Range; label: MessageKey }[] = [
  { days: 1, label: "shRange1" },
  { days: 7, label: "shRange7" },
  { days: 30, label: "shRange30" },
  { days: 365, label: "shRange365" },
];

/** « ptTop » → « rlTop » : la règle qui produit le point. */
function ruleKey(key: string): MessageKey {
  return `rl${key.slice(2)}` as MessageKey;
}

function PriceChart({ points, ui }: { points: ChartPoint[]; ui: "fr" | "en" }) {
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return null;
  const step = Math.max(1, Math.floor(points.length / 240));
  const sampled = points.filter((_, index) => index % step === 0 || index === points.length - 1);
  const values = sampled.map((point) => point.v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const first = sampled[0];
  const last = sampled[sampled.length - 1];
  if (!first || !last) return null;
  const x = (index: number) => (index / (sampled.length - 1)) * 600;
  const y = (value: number) => 190 - ((value - min) / span) * 170;
  const line = sampled.map((point, index) => `${x(index).toFixed(1)},${y(point.v).toFixed(1)}`).join(" ");
  const area = `0,200 ${line} 600,200`;
  const up = last.v >= first.v;
  const focus = hover === null ? null : sampled[hover];
  const long = last.t - first.t > 2 * 24 * 3600 * 1000;
  const label = (stamp: number) =>
    Number.isNaN(new Date(stamp).getTime())
      ? ""
      : long
        ? formatDate(new Date(stamp).toISOString(), ui, last.t - first.t > 200 * 24 * 3600 * 1000)
        : new Date(stamp).toLocaleTimeString(ui === "en" ? "en-US" : "fr-FR", { hour: "2-digit", minute: "2-digit" });
  return (
    <figure className="chart">
      <svg
        className={up ? "chart-svg up" : "chart-svg down"}
        viewBox="0 0 600 200"
        preserveAspectRatio="none"
        role="img"
        aria-label={`${formatEur(first.v, ui)} → ${formatEur(last.v, ui)}`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const ratio = (event.clientX - box.left) / box.width;
          setHover(Math.max(0, Math.min(sampled.length - 1, Math.round(ratio * (sampled.length - 1)))));
        }}
      >
        <polygon className="chart-area" points={area} />
        <polyline fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke" points={line} />
        {focus && hover !== null ? (
          <line className="chart-cursor" x1={x(hover)} x2={x(hover)} y1="0" y2="200" vectorEffect="non-scaling-stroke" />
        ) : null}
      </svg>
      <figcaption className="chart-caption">
        {focus ? (
          <>
            <strong className="mono">{formatEur(focus.v, ui)}</strong> <span className="note">{label(focus.t)}</span>
          </>
        ) : (
          <>
            <span className="note">
              {label(first.t)} – {label(last.t)}
            </span>{" "}
            <span className="note">
              min {formatEur(min, ui)} · max {formatEur(max, ui)}
            </span>
          </>
        )}
      </figcaption>
    </figure>
  );
}

function Figure({ label, value, extra }: { label: string; value: string; extra?: ReactNode }) {
  return (
    <div className="figure">
      <span className="note">{label}</span>
      <strong className="mono">{value}</strong>
      {extra}
    </div>
  );
}

function mentions(story: Story, sheet: CoinSheet): boolean {
  const text = `${story.title} ${story.summary}`;
  const name = sheet.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const symbol = sheet.symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`\\b${name}\\b`, "i").test(text)) return true;
  return symbol.length >= 3 && new RegExp(`\\b${symbol}\\b`).test(text);
}

export function SheetsView({
  coin,
  stories,
  onCoin,
  onOpenStory,
}: {
  coin: string;
  stories: Story[];
  onCoin: (id: string) => void;
  onOpenStory: (id: string) => void;
}) {
  const { ui, phrase } = useI18n();
  const [list, setList] = useState<Coin[]>([]);
  const [sheet, setSheet] = useState<CoinSheet | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<Range>(30);
  const [chart, setChart] = useState<ChartPoint[]>([]);
  const [chartFailed, setChartFailed] = useState(false);

  useEffect(() => {
    if (!inDesktop()) return;
    readMarket(false)
      .then((file) => setList(parseMarket(file.json)))
      .catch(() => setList([]));
  }, []);

  useEffect(() => {
    let alive = true;
    if (!inDesktop()) {
      setLoading(false);
      setError(t(ui, "mkOutside"));
      return;
    }
    setLoading(true);
    setError(null);
    readCoin(coin, false)
      .then((file) => {
        if (!alive) return;
        setSheet(parseCoin(file.json, ui));
        setFetchedAt(file.fetchedAt);
      })
      .catch((reason: unknown) => {
        if (!alive) return;
        setSheet(null);
        setError(String(reason ?? ""));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [coin, ui]);

  useEffect(() => {
    let alive = true;
    if (!inDesktop()) return;
    setChartFailed(false);
    readChart(coin, range)
      .then((file) => {
        if (alive) setChart(parseChart(file.json));
      })
      .catch(() => {
        if (!alive) return;
        setChart([]);
        setChartFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [coin, range]);

  const options = list.some((item) => item.id === coin) ? list : [...list, { id: coin, name: sheet?.name ?? coin, symbol: sheet?.symbol ?? "" } as Coin];
  const points = sheet ? sheetPoints(sheet, ui) : [];
  const strong = points.filter((point) => point.tone === "plus");
  const weak = points.filter((point) => point.tone === "minus");
  const news = sheet ? stories.filter((story) => mentions(story, sheet)).slice(0, 6) : [];
  const paragraphs = sheet?.description ? sheet.description.split(/\n\s*\n/).filter(Boolean).slice(0, 5) : [];

  return (
    <section className="sheet">
      <p className="lede">{t(ui, "shLede")}</p>
      <div className="price-tools">
        <label className="compact-field">
          <span className="sr-only">{t(ui, "shPick")}</span>
          <select className="coin-select" value={coin} onChange={(event) => onCoin(event.target.value)}>
            {options.map((item) => (
              <option key={item.id} value={item.id}>
                {item.rank ? `${item.rank}. ` : ""}
                {item.name}
                {item.symbol ? ` (${item.symbol})` : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      {loading && !sheet ? <p className="note">{t(ui, "shReading")}</p> : null}
      {error && !sheet ? <p className="empty">{t(ui, "shFailed", { error: sourceError(error, ui) })}</p> : null}
      {sheet ? (
        <>
          <header className="sheet-head">
            <CoinLogo src={sheet.image} size={44} />
            <div>
              <h3>
                {sheet.name} <span className="note">{sheet.symbol}</span>
                {sheet.rank ? <span className="pill">#{sheet.rank}</span> : null}
              </h3>
              <p className="sheet-price">
                <strong className="mono">{formatEur(sheet.price, ui)}</strong>{" "}
                <span className={moveClass(sheet.change24h)}>{formatPct(sheet.change24h, ui)} · 24 h</span>
              </p>
            </div>
          </header>

          <div className="panel-card">
            <div className="chart-head">
              <h4>{t(ui, "shChart")}</h4>
              <div className="filters" role="group" aria-label={t(ui, "shChart")}>
                {RANGES.map((item) => (
                  <button key={item.days} type="button" aria-pressed={range === item.days} onClick={() => setRange(item.days)}>
                    {t(ui, item.label)}
                  </button>
                ))}
              </div>
            </div>
            {chart.length > 1 ? <PriceChart points={chart} ui={ui} /> : null}
            {chartFailed ? <p className="note">{t(ui, "shChartFailed")}</p> : null}
            <div className="change-row">
              {([
                ["sh24", sheet.change24h],
                ["sh7", sheet.change7d],
                ["sh30", sheet.change30d],
                ["sh1y", sheet.change1y],
              ] as [MessageKey, number | null][]).map(([label, value]) => (
                <span key={label}>
                  <span className="note">{t(ui, label)}</span> <span className={moveClass(value)}>{formatPct(value, ui)}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="points-grid">
            <div className="panel-card points plus">
              <h4>{t(ui, "shStrong")}</h4>
              {strong.length === 0 ? <p className="note">{t(ui, "shNoPoint")}</p> : null}
              <ul>
                {strong.map((point) => (
                  <li key={point.key}>
                    {t(ui, point.key as MessageKey, point.vars)}
                    <br />
                    <small>{t(ui, "shRule", { rule: t(ui, ruleKey(point.key)) })}</small>
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel-card points minus">
              <h4>{t(ui, "shWatch")}</h4>
              {weak.length === 0 ? <p className="note">{t(ui, "shNoPoint")}</p> : null}
              <ul>
                {weak.map((point) => (
                  <li key={point.key}>
                    {t(ui, point.key as MessageKey, point.vars)}
                    <br />
                    <small>{t(ui, "shRule", { rule: t(ui, ruleKey(point.key)) })}</small>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="note">{t(ui, "shPointsNote")}</p>

          <h4>{t(ui, "shKey")}</h4>
          <div className="figure-grid">
            <Figure label={t(ui, "shCap")} value={formatBig(sheet.marketCap, ui)} />
            <Figure label={t(ui, "shFdv")} value={formatBig(sheet.fdv, ui)} />
            <Figure label={t(ui, "shVolume")} value={formatBig(sheet.volume, ui)} />
            <Figure label={t(ui, "shCirculating")} value={formatSupply(sheet.circulating, sheet.symbol, ui)} />
            <Figure
              label={t(ui, "shMax")}
              value={sheet.maxSupply === null ? t(ui, "shNoMax") : formatSupply(sheet.maxSupply, sheet.symbol, ui)}
            />
            <Figure
              label={t(ui, "shAth")}
              value={formatEur(sheet.ath, ui)}
              extra={
                sheet.athDate ? (
                  <span className="note">
                    {formatDate(sheet.athDate, ui)} · <span className={moveClass(sheet.athChange)}>{formatPct(sheet.athChange, ui)}</span>
                  </span>
                ) : null
              }
            />
            <Figure
              label={t(ui, "shAtl")}
              value={formatEur(sheet.atl, ui)}
              extra={sheet.atlDate ? <span className="note">{formatDate(sheet.atlDate, ui)}</span> : null}
            />
            {sheet.genesis ? <Figure label={t(ui, "shGenesis")} value={formatDate(sheet.genesis, ui)} /> : null}
            {sheet.algorithm ? <Figure label={t(ui, "shAlgo")} value={sheet.algorithm} /> : null}
          </div>

          <h4>{t(ui, "shAbout")}</h4>
          {paragraphs.length === 0 ? <p className="note">{t(ui, "shNoDesc")}</p> : null}
          {sheet.descriptionLang === "en" && ui === "fr" && paragraphs.length > 0 ? <p className="note">{t(ui, "shDescEn")}</p> : null}
          <div className="sheet-about">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          {sheet.categories.length > 0 ? (
            <p className="tag-row">
              <span className="note">{t(ui, "shCategories")} · </span>
              {sheet.categories.map((category) => (
                <span className="pill" key={category}>
                  {category}
                </span>
              ))}
            </p>
          ) : null}

          <h4>{t(ui, "shLinks")}</h4>
          <p className="link-row">
            {sheet.homepage ? (
              <a href={sheet.homepage} target="_blank" rel="noreferrer noopener">
                {t(ui, "shSite")}
              </a>
            ) : null}
            {sheet.whitepaper ? (
              <a href={sheet.whitepaper} target="_blank" rel="noreferrer noopener">
                {t(ui, "shWhitepaper")}
              </a>
            ) : null}
            {sheet.explorer ? (
              <a href={sheet.explorer} target="_blank" rel="noreferrer noopener">
                {t(ui, "shExplorer")}
              </a>
            ) : null}
            {sheet.github ? (
              <a href={sheet.github} target="_blank" rel="noreferrer noopener">
                {t(ui, "shGithub")}
              </a>
            ) : null}
            <a href={`https://www.coingecko.com/${ui === "fr" ? "fr/pi%C3%A8ces" : "en/coins"}/${sheet.id}`} target="_blank" rel="noreferrer noopener">
              CoinGecko
            </a>
          </p>
          {sheet.sentimentUp !== null ? (
            <p className="note">{t(ui, "shSentiment", { pct: `${Math.round(sheet.sentimentUp)} %` })}</p>
          ) : null}
          {sheet.watchers !== null ? (
            <p className="note">{t(ui, "shWatchers", { count: formatBig(sheet.watchers, ui, false) })}</p>
          ) : null}

          <h4>{t(ui, "shNews")}</h4>
          {news.length === 0 ? <p className="note">{t(ui, "shNoNews")}</p> : null}
          <ul className="plain-list">
            {news.map((story) => (
              <li key={story.id}>
                <button type="button" className="actor-card" onClick={() => onOpenStory(story.id)}>
                  <strong>{phrase(story.title, story.language)}</strong>
                  <span className="note">
                    {formatMoment(story.publishedAt, ui)} · {story.sources[0]?.outlet ?? ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {fetchedAt ? <p className="note">{t(ui, "mkRead", { when: formatMoment(fetchedAt, ui) })}</p> : null}
          <p className="note">{t(ui, "notAdvice")}</p>
        </>
      ) : null}
    </section>
  );
}
