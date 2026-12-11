// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { categoryLabel, stanceLabel, t } from "@/i18n";
import { inDesktop, readFearGreed } from "@/lib/desktop";
import { formatMoment } from "@/lib/format";
import { fearGreedLabel, parseFearGreed, type FearGreed } from "@/lib/market";
import type { FeedConfig, SourceHealth, WireItem } from "@/lib/types";

function tone(value: number): string {
  if (value < 25) return "fng extreme-fear";
  if (value < 45) return "fng fear";
  if (value <= 55) return "fng neutral";
  if (value <= 75) return "fng greed";
  return "fng extreme-greed";
}

function Gauge({ value }: { value: number }) {
  const angle = Math.PI * (1 - value / 100);
  const x = 100 + Math.cos(angle) * 78;
  const y = 100 - Math.sin(angle) * 78;
  return (
    <svg className="gauge" viewBox="0 0 200 112" aria-hidden="true">
      <defs>
        <linearGradient id="fng-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#e03545" />
          <stop offset="50%" stopColor="#d9b44a" />
          <stop offset="100%" stopColor="#3fae6a" />
        </linearGradient>
      </defs>
      <path d="M 16 100 A 84 84 0 0 1 184 100" fill="none" stroke="url(#fng-grad)" strokeWidth="12" strokeLinecap="round" />
      <line x1="100" y1="100" x2={x} y2={y} stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="100" r="5" fill="currentColor" />
    </svg>
  );
}

function FearGreedCard() {
  const { ui } = useI18n();
  const [rows, setRows] = useState<FearGreed[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!inDesktop()) {
      setFailed(true);
      return;
    }
    readFearGreed(false)
      .then((file) => setRows(parseFearGreed(file.json)))
      .catch(() => setFailed(true));
  }, []);

  const today = rows[0];
  const past: [string, FearGreed | undefined][] = [
    [t(ui, "prFngYesterday"), rows[1]],
    [t(ui, "prFngWeek"), rows[7]],
    [t(ui, "prFngMonth"), rows[30]],
  ];
  const history = rows.slice(0, 31).reverse();

  return (
    <article className="panel-card fng-card">
      <h3>{t(ui, "prFng")}</h3>
      {failed && !today ? <p className="note">{t(ui, "prFngFailed")}</p> : null}
      {today ? (
        <div className="fng-body">
          <div className="fng-main">
            <Gauge value={today.value} />
            <p className={tone(today.value)}>
              <strong>{today.value}</strong> {fearGreedLabel(today.label, ui)}
            </p>
          </div>
          <ul className="fng-past">
            {past.map(([label, row]) =>
              row ? (
                <li key={label}>
                  <span className="note">{label}</span>
                  <span className={tone(row.value)}>
                    <strong>{row.value}</strong> {fearGreedLabel(row.label, ui)}
                  </span>
                </li>
              ) : null,
            )}
          </ul>
          <div className="fng-bars" aria-hidden="true">
            {history.map((row) => (
              <span key={row.day} className={tone(row.value)} style={{ height: `${Math.max(4, row.value)}%` }} title={`${row.day} · ${row.value}`} />
            ))}
          </div>
        </div>
      ) : null}
      <p className="note">{t(ui, "prFngNote")}</p>
    </article>
  );
}

export function ProsView({ items, health, feeds }: { items: WireItem[]; health: SourceHealth[]; feeds: FeedConfig[] }) {
  const { ui, phrase } = useI18n();
  const [outlet, setOutlet] = useState<string | null>(null);
  const sources = feeds.filter((feed) => feed.desk === "analyses");
  const stanceOf = new Map(sources.map((feed) => [feed.id, feed.stance]));
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.outletId, (counts.get(item.outletId) ?? 0) + 1);
  const shown = outlet ? items.filter((item) => item.outletId === outlet) : items;
  const silent = new Set(health.filter((source) => !source.ok).map((source) => source.id));

  return (
    <section className="pros">
      <p className="lede">{t(ui, "prLede")}</p>
      <FearGreedCard />
      <div className="filters pros-filter" role="group" aria-label={t(ui, "prSources")}>
        <button type="button" aria-pressed={outlet === null} onClick={() => setOutlet(null)}>
          {t(ui, "prAll")} <em>{items.length}</em>
        </button>
        {sources.map((feed) =>
          counts.get(feed.id) ? (
            <button key={feed.id} type="button" aria-pressed={outlet === feed.id} onClick={() => setOutlet(feed.id)}>
              {feed.outlet} <em>{counts.get(feed.id)}</em>
            </button>
          ) : null,
        )}
      </div>
      {shown.length === 0 ? <p className="empty">{t(ui, "prEmpty")}</p> : null}
      <ul className="plain-list analyses">
        {shown.map((item) => (
          <li key={item.id}>
            <article className="story-card analysis-card">
              <p className="kicker">
                <strong>{item.outlet}</strong>
                {stanceOf.get(item.outletId) ? <span className="stance"> · {stanceLabel(stanceOf.get(item.outletId)!, ui)}</span> : null} ·{" "}
                {categoryLabel(item.category, ui)} · {formatMoment(item.publishedAt, ui)}
              </p>
              <h3>
                <a href={item.url} target="_blank" rel="noreferrer noopener">
                  {phrase(item.title, item.language)}
                </a>
              </h3>
              {item.summary ? <p className="summary">{phrase(item.summary, item.language)}</p> : null}
              <p className="note">
                {t(ui, "excerptFrom", { outlet: item.outlet })}{" "}
                <a href={item.url} target="_blank" rel="noreferrer noopener">
                  {t(ui, "prRead")} →
                </a>
              </p>
            </article>
          </li>
        ))}
      </ul>
      <p className="side-label">{t(ui, "prSources")}</p>
      <p className="link-row">
        {sources.map((feed) => (
          <span key={feed.id}>
            <a href={feed.homepage} target="_blank" rel="noreferrer noopener" className={silent.has(feed.id) ? "muted" : undefined}>
              {feed.outlet}
            </a>{" "}
            <small>({feed.stance ? stanceLabel(feed.stance, ui) : t(ui, "stanceCustom")})</small>
          </span>
        ))}
      </p>
      <p className="note">{t(ui, "prBalance")}</p>
      <p className="note">{t(ui, "notAdvice")}</p>
    </section>
  );
}
