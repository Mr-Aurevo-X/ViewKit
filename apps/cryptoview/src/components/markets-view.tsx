// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { sourceError, t } from "@/i18n";
import { inDesktop, readGlobal, readMarket, type MarketFile } from "@/lib/desktop";
import { formatMoment } from "@/lib/format";
import { BubblesView } from "./bubbles-view";
import {
  formatBig,
  formatEur,
  formatPct,
  moveClass,
  parseGlobal,
  parseMarket,
  type Coin,
  type GlobalMarket,
} from "@/lib/market";

const AUTO_MS = 2 * 60 * 1000;
const MODE_KEY = "cryptoview.markets.mode";

function initialMode(): "table" | "bubbles" {
  try {
    return localStorage.getItem(MODE_KEY) === "bubbles" ? "bubbles" : "table";
  } catch {
    return "table";
  }
}

export function Spark({ values, up }: { values: number[]; up: boolean | null }) {
  if (values.length < 2) return null;
  const step = Math.max(1, Math.floor(values.length / 60));
  const sampled = values.filter((_, index) => index % step === 0);
  const min = Math.min(...sampled);
  const max = Math.max(...sampled);
  const span = max - min || 1;
  const coords = sampled
    .map((value, index) => {
      const x = (index / (sampled.length - 1)) * 100;
      const y = 30 - ((value - min) / span) * 26;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  return (
    <svg className={up === null ? "spark" : up ? "spark up" : "spark down"} viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <polyline fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" points={coords} />
    </svg>
  );
}

export function CoinLogo({ src, size = 20 }: { src: string | null; size?: number }) {
  if (!src) return <span className="coin-logo empty" style={{ width: size, height: size }} aria-hidden="true" />;
  return <img className="coin-logo" src={src} width={size} height={size} alt="" loading="lazy" referrerPolicy="no-referrer" />;
}

export function MarketsView({
  watch,
  onToggleWatch,
  onOpen,
}: {
  watch: string[];
  onToggleWatch: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const { ui } = useI18n();
  const [file, setFile] = useState<MarketFile | null>(null);
  const [global, setGlobal] = useState<GlobalMarket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [onlyWatch, setOnlyWatch] = useState(false);
  const [mode, setModeState] = useState<"table" | "bubbles">(initialMode);

  function setMode(next: "table" | "bubbles") {
    setModeState(next);
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch {
      // Le choix d'affichage est un confort.
    }
  }

  async function load(force: boolean) {
    if (!inDesktop()) {
      setLoading(false);
      setError(t(ui, "mkOutside"));
      return;
    }
    setLoading(true);
    const [markets, totals] = await Promise.allSettled([readMarket(force), readGlobal(force)]);
    if (markets.status === "fulfilled") {
      setFile(markets.value);
      setError(null);
    } else {
      setError(String(markets.reason ?? ""));
    }
    if (totals.status === "fulfilled") setGlobal(parseGlobal(totals.value.json));
    setLoading(false);
  }

  useEffect(() => {
    void load(false);
    const timer = window.setInterval(() => void load(false), AUTO_MS);
    return () => window.clearInterval(timer);
  }, []);

  const coins: Coin[] = file ? parseMarket(file.json) : [];
  const needle = filter.trim().toLowerCase();
  const shown = coins.filter((coin) => {
    if (onlyWatch && !watch.includes(coin.id)) return false;
    if (!needle) return true;
    return coin.name.toLowerCase().includes(needle) || coin.symbol.toLowerCase().includes(needle);
  });

  return (
    <section className="markets">
      <p className="lede">{t(ui, "mkLede")}</p>
      {global ? (
        <div className="stat-row">
          <div className="stat">
            <span className="note">{t(ui, "mkTotal")}</span>
            <strong>{formatBig(global.marketCap, ui)}</strong>
            <span className={moveClass(global.change24h)}>{formatPct(global.change24h, ui)}</span>
          </div>
          <div className="stat">
            <span className="note">{t(ui, "mkVolume")}</span>
            <strong>{formatBig(global.volume, ui)}</strong>
          </div>
          <div className="stat">
            <span className="note">{t(ui, "mkDominance")}</span>
            <strong>
              {formatPct(global.btcDominance, ui).replace("+", "")} · {formatPct(global.ethDominance, ui).replace("+", "")}
            </strong>
          </div>
          <div className="stat">
            <span className="note">{t(ui, "mkCoins")}</span>
            <strong>{global.coins?.toLocaleString(ui === "en" ? "en-US" : "fr-FR") ?? "—"}</strong>
          </div>
        </div>
      ) : null}
      <div className="price-tools">
        <div className="filters view-switch" role="group" aria-label={t(ui, "bbView")}>
          <button type="button" aria-pressed={mode === "table"} onClick={() => setMode("table")}>
            {t(ui, "bbTable")}
          </button>
          <button type="button" aria-pressed={mode === "bubbles"} onClick={() => setMode("bubbles")}>
            {t(ui, "bbBubbles")}
          </button>
        </div>
        <button type="button" aria-pressed={!onlyWatch} onClick={() => setOnlyWatch(false)}>
          {t(ui, "mkAll")}
        </button>
        <button type="button" aria-pressed={onlyWatch} onClick={() => setOnlyWatch(true)}>
          ★ {t(ui, "mkWatch")} <em>{watch.length}</em>
        </button>
        <input
          className="coin-filter"
          value={filter}
          placeholder={t(ui, "mkFilter")}
          aria-label={t(ui, "mkFilter")}
          onChange={(event) => setFilter(event.target.value.slice(0, 40))}
        />
        <button type="button" onClick={() => void load(true)} disabled={loading}>
          {loading ? t(ui, "mkReading") : t(ui, "mkRefresh")}
        </button>
      </div>
      {file ? (
        <p className="note">
          {file.stale
            ? t(ui, "mkKept", { when: formatMoment(file.fetchedAt, ui), error: sourceError(file.error ?? "", ui) })
            : t(ui, "mkRead", { when: formatMoment(file.fetchedAt, ui) })}
        </p>
      ) : null}
      {error && !file ? <p className="empty">{t(ui, "mkFailed", { error: sourceError(error, ui) })}</p> : null}
      {loading && !file ? (
        <div aria-hidden="true">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : null}
      {file && mode === "bubbles" ? <BubblesView coins={shown} onOpen={onOpen} /> : null}
      {file && mode === "table" ? (
        <div className="table-wrap">
          <table className="coin-table">
            <thead>
              <tr>
                <th aria-label={t(ui, "mkWatch")} />
                <th className="num">{t(ui, "mkRank")}</th>
                <th>{t(ui, "mkName")}</th>
                <th className="num">{t(ui, "mkPrice")}</th>
                <th className="num">{t(ui, "mk1h")}</th>
                <th className="num">{t(ui, "mk24h")}</th>
                <th className="num">{t(ui, "mk7d")}</th>
                <th className="num wide">{t(ui, "mkCap")}</th>
                <th className="num wide">{t(ui, "mkVol")}</th>
                <th className="wide">{t(ui, "mkSpark")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((coin) => {
                const starred = watch.includes(coin.id);
                return (
                  <tr key={coin.id} onClick={() => onOpen(coin.id)}>
                    <td>
                      <button
                        type="button"
                        className={starred ? "star on" : "star"}
                        aria-pressed={starred}
                        aria-label={starred ? t(ui, "mkUnstar") : t(ui, "mkStar")}
                        onClick={(event) => {
                          event.stopPropagation();
                          onToggleWatch(coin.id);
                        }}
                      >
                        {starred ? "★" : "☆"}
                      </button>
                    </td>
                    <td className="num note">{coin.rank ?? "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="coin-name"
                        aria-label={t(ui, "mkOpen", { name: coin.name })}
                        onClick={(event) => {
                          event.stopPropagation();
                          onOpen(coin.id);
                        }}
                      >
                        <CoinLogo src={coin.image} />
                        <strong>{coin.name}</strong>
                        <span className="note">{coin.symbol}</span>
                      </button>
                    </td>
                    <td className="num mono">{formatEur(coin.price, ui)}</td>
                    <td className={`num ${moveClass(coin.change1h)}`}>{formatPct(coin.change1h, ui)}</td>
                    <td className={`num ${moveClass(coin.change24h)}`}>{formatPct(coin.change24h, ui)}</td>
                    <td className={`num ${moveClass(coin.change7d)}`}>{formatPct(coin.change7d, ui)}</td>
                    <td className="num wide">{formatBig(coin.marketCap, ui)}</td>
                    <td className="num wide">{formatBig(coin.volume, ui)}</td>
                    <td className="wide spark-cell">
                      <Spark values={coin.spark} up={coin.change7d === null ? null : coin.change7d >= 0} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      {file && shown.length === 0 ? <p className="empty">{t(ui, "mkEmpty")}</p> : null}
      <p className="note">
        {t(ui, "notAdvice")}{" "}
        <a href="https://www.coingecko.com" target="_blank" rel="noreferrer noopener">
          {t(ui, "mkCredit")}
        </a>
      </p>
    </section>
  );
}
