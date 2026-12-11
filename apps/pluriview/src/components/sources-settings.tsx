/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { deskLabel, sourceError, t, type MessageKey } from "@/i18n";
import { DESKS } from "@/lib/desks";
import { FEEDS, MAX_CUSTOM_FEEDS, makeCustomFeed } from "@/lib/feeds";
import { sortForReview, sourceStatus } from "@/lib/source-status";
import type { DeskId, FeedLanguage, ReaderSettings, SourceHealth, UiLang } from "@/lib/types";

type Row = { id: string; outlet: string; desk: DeskId; custom: boolean; enabled: boolean; health: SourceHealth | null };

function statusText(row: Row, ui: UiLang, now: number): { text: string; watch: boolean } {
  if (!row.enabled) return { text: t(ui, "srcOff"), watch: false };
  if (!row.health) return { text: t(ui, "srcPending"), watch: false };
  const status = sourceStatus(row.health, now);
  if (status.level === "watch" && status.reason === "failing") {
    const why = sourceError(row.health.error ?? "", ui);
    const since = status.days === null ? t(ui, "srcNever") : t(ui, "srcFailing", { days: status.days });
    return { text: `${since} · ${why}`, watch: true };
  }
  if (status.level === "watch") {
    return { text: status.days === null ? t(ui, "srcQuietNone") : t(ui, "srcQuiet", { days: status.days }), watch: true };
  }
  if (status.level === "blip") return { text: sourceError(row.health.error ?? "", ui), watch: false };
  return { text: t(ui, "headlines", { count: row.health.items, ms: row.health.ms }), watch: false };
}

const ADD_ERRORS: Record<"url" | "duplicate" | "full", MessageKey> = {
  url: "srcErrUrl",
  duplicate: "srcErrDuplicate",
  full: "srcErrFull",
};

export function SourcesSettings({
  settings,
  health,
  onChange,
  onRefresh,
  refreshing,
}: {
  settings: ReaderSettings;
  health: SourceHealth[];
  onChange: (patch: Partial<ReaderSettings>) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const { ui } = useI18n();
  const [now] = useState(() => Date.now());
  const [url, setUrl] = useState("");
  const [outlet, setOutlet] = useState("");
  const [desk, setDesk] = useState<DeskId>("be");
  const [language, setLanguage] = useState<FeedLanguage>("fr");
  const [error, setError] = useState<MessageKey | null>(null);

  const byId = new Map(health.map((source) => [source.id, source]));
  const off = new Set(settings.disabledFeeds);
  const rows: Row[] = [
    ...FEEDS.map((feed) => ({
      id: feed.id,
      outlet: feed.outlet,
      desk: feed.desk,
      custom: false,
      enabled: !off.has(feed.id),
      health: byId.get(feed.id) ?? null,
    })),
    ...settings.customFeeds.map((feed) => ({
      id: feed.id,
      outlet: feed.outlet,
      desk: feed.desk,
      custom: true,
      enabled: true,
      health: byId.get(feed.id) ?? null,
    })),
  ];
  const order = new Map(sortForReview(health, now).map((source, index) => [source.id, index]));
  const sorted = [...rows].sort(
    (left, right) =>
      Number(!left.enabled) - Number(!right.enabled) ||
      (order.get(left.id) ?? health.length) - (order.get(right.id) ?? health.length) ||
      left.outlet.localeCompare(right.outlet, "fr"),
  );
  const shown = sorted.map((row) => ({ row, status: statusText(row, ui, now) }));
  const watching = shown.filter((entry) => entry.status.watch).length;
  const ok = health.filter((source) => source.ok).length;

  function toggle(id: string, enabled: boolean) {
    onChange({
      disabledFeeds: enabled ? settings.disabledFeeds.filter((item) => item !== id) : [...settings.disabledFeeds, id],
    });
  }

  function add(event: FormEvent) {
    event.preventDefault();
    const made = makeCustomFeed({ url, outlet, desk, language }, settings.customFeeds);
    if (typeof made === "string") {
      setError(ADD_ERRORS[made]);
      return;
    }
    setError(null);
    setUrl("");
    setOutlet("");
    onChange({ customFeeds: [...settings.customFeeds, made] });
  }

  return (
    <fieldset className="sources">
      <legend>{t(ui, "health", { ok, total: health.length || 0 })}</legend>
      <p className="note" role="status">
        {watching > 0 ? t(ui, "srcWatchCount", { count: watching }) : t(ui, "srcAllGood")}
      </p>
      <p className="note">{t(ui, "srcHint")}</p>
      <button type="button" onClick={onRefresh} disabled={refreshing}>
        {refreshing ? t(ui, "updating") : t(ui, "reread")}
      </button>
      <ul className="health-list">
        {shown.map(({ row, status }) => (
          <li key={row.id} className={status.watch ? "source-watch" : undefined}>
            <label className="check">
              {row.custom ? null : (
                <input type="checkbox" checked={row.enabled} onChange={(event) => toggle(row.id, event.target.checked)} />
              )}
              <strong>{row.outlet}</strong>
            </label>{" "}
            <span className="note">
              {deskLabel(row.desk, ui)}
              {row.custom ? ` · ${t(ui, "srcCustom")}` : ""} · {status.text}
            </span>
            {row.custom ? (
              <button
                type="button"
                className="source-remove"
                onClick={() => onChange({ customFeeds: settings.customFeeds.filter((feed) => feed.id !== row.id) })}
              >
                {t(ui, "srcRemove")}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      <form className="source-add" onSubmit={add}>
        <p className="side-label">{t(ui, "srcAddTitle", { max: MAX_CUSTOM_FEEDS })}</p>
        <label>
          {t(ui, "srcUrl")}
          <input type="url" required placeholder="https://" value={url} onChange={(event) => setUrl(event.target.value)} />
        </label>
        <label>
          {t(ui, "srcName")}
          <input type="text" maxLength={60} value={outlet} onChange={(event) => setOutlet(event.target.value)} />
        </label>
        <label>
          {t(ui, "srcDesk")}
          <select value={desk} onChange={(event) => setDesk(event.target.value as DeskId)}>
            {DESKS.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {deskLabel(entry.id, ui)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t(ui, "srcLanguage")}
          <select value={language} onChange={(event) => setLanguage(event.target.value as FeedLanguage)}>
            <option value="fr">{t(ui, "langFr")}</option>
            <option value="nl">{t(ui, "langNl")}</option>
            <option value="de">{t(ui, "langDe")}</option>
            <option value="lb">{t(ui, "langLb")}</option>
            <option value="en">{t(ui, "langEn")}</option>
          </select>
        </label>
        {error ? (
          <p className="note" role="alert">
            {t(ui, error)}
          </p>
        ) : null}
        <button type="submit">{t(ui, "srcAdd")}</button>
      </form>
    </fieldset>
  );
}
