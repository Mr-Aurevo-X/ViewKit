/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { localeOf, t, type MessageKey } from "@/i18n";
import { formatMoment } from "@/lib/format";
import { MARKET_GROUPS, loadMarkets, type MarketGroup, type MarketPayload, type Quote } from "@/lib/markets";
import type { UiLang } from "@/lib/types";

const REFRESH_MS = 2 * 60 * 1000;

const LABEL_KEY: Record<string, MessageKey> = {
  gold: "instGold",
  brent: "instBrent",
  "ecb-deposit": "instEcbDeposit",
  "ecb-refi": "instEcbRefi",
};

const GROUP_KEY: Record<MarketGroup, MessageKey> = {
  indices: "marketsGroupIndices",
  commodities: "marketsGroupCommodities",
  fx: "marketsGroupFx",
  rates: "marketsGroupRates",
};

function label(quote: Quote, ui: UiLang): string {
  const key = LABEL_KEY[quote.id];
  return key ? t(ui, key) : quote.label;
}

function value(quote: Quote, ui: UiLang): string {
  const locale = localeOf(ui);
  if (quote.unit === "%") return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(quote.value)} %`;
  if (quote.unit === "pts") return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(quote.value);
  const digits = quote.value < 10 ? 4 : 2;
  return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: digits }).format(quote.value)} ${quote.unit}`;
}

function change(quote: Quote, ui: UiLang): string {
  if (quote.change == null) return "—";
  const sign = quote.change > 0 ? "+" : "";
  const amount = new Intl.NumberFormat(localeOf(ui), { maximumFractionDigits: 2 }).format(quote.change);
  const span = quote.source === "yahoo" ? t(ui, "marketsChangeClose") : t(ui, "marketsChangeEcb");
  return `${sign}${amount} % ${span}`;
}

function asOf(quote: Quote, ui: UiLang): string {
  return quote.asOf.includes("T") ? formatMoment(quote.asOf, ui) : quote.asOf;
}

export function MarketsView() {
  const { ui } = useI18n();
  const [payload, setPayload] = useState<MarketPayload | null>(null);
  const [busy, setBusy] = useState(false);

  const read = useCallback(async (force: boolean) => {
    setBusy(true);
    try {
      setPayload(await loadMarkets(force));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void read(false);
    const timer = window.setInterval(() => void read(false), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [read]);

  return (
    <section className="markets">
      <p className="lede">{t(ui, "marketsLede")}</p>
      {payload && payload.quotes.length > 0 ? (
        MARKET_GROUPS.map((group) => {
          const quotes = payload.quotes.filter((quote) => quote.group === group);
          if (quotes.length === 0) return null;
          return (
            <section className="market-group" key={group}>
              <h2>{t(ui, GROUP_KEY[group])}</h2>
              <div className="price-grid">
                {quotes.map((quote) => (
                  <article className="panel-card price-card" key={quote.id}>
                    <h3>{label(quote, ui)}</h3>
                    <p className="price-now">{value(quote, ui)}</p>
                    <p className={`meta ${quote.change == null ? "" : quote.change >= 0 ? "up" : "down"}`.trim()}>{change(quote, ui)}</p>
                    <p className="meta">
                      {t(ui, "marketsAsOf")} · {asOf(quote, ui)}
                    </p>
                    {quote.kept ? <p className="meta">{t(ui, "marketsStale")}</p> : null}
                  </article>
                ))}
              </div>
            </section>
          );
        })
      ) : (
        <p className="empty">{t(ui, "marketsEmpty")}</p>
      )}
      <p className="note">
        {payload?.stale ? `${t(ui, "marketsStale")} · ` : ""}
        {payload ? formatMoment(payload.fetchedAt, ui) : ""}{" "}
        <button type="button" onClick={() => void read(true)} disabled={busy}>
          {busy ? t(ui, "reading") : t(ui, "marketsRefresh")}
        </button>
      </p>
      <p className="note">{t(ui, "marketsCredit")}</p>
    </section>
  );
}
