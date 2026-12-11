// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { deskLabel, sourceError, t } from "@/i18n";
import { fetchFeeds, inDesktop } from "@/lib/desktop";
import {
  FEEDS,
  MAX_CUSTOM_FEEDS,
  customFeedUrl,
  customToConfig,
} from "@/lib/feeds";
import { looksLikeFeed, parseFeed } from "@/lib/rss";
import { fnv1a } from "@/lib/text";
import type {
  CustomFeed,
  DeskId,
  FeedLanguage,
  ReaderSettings,
  SourceHealth,
} from "@/lib/types";

const DESK_CHOICES: DeskId[] = [
  "marches",
  "bitcoin",
  "altcoins",
  "regulation",
  "analyses",
];
const LANGUAGE_CHOICES: {
  id: FeedLanguage;
  key: "langFr" | "langEn" | "langDe";
}[] = [
  { id: "fr", key: "langFr" },
  { id: "en", key: "langEn" },
  { id: "de", key: "langDe" },
];

type Row = { id: string; outlet: string; desk: DeskId; custom: boolean };

export function SourcesSettings({
  settings,
  health,
  onChange,
}: {
  settings: ReaderSettings;
  health: SourceHealth[];
  onChange: (patch: Partial<ReaderSettings>) => void;
}) {
  const { ui } = useI18n();
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [desk, setDesk] = useState<DeskId>("marches");
  const [language, setLanguage] = useState<FeedLanguage>("fr");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const off = new Set(settings.disabledFeeds);
  const byId = new Map(health.map((source) => [source.id, source]));
  const rows: Row[] = [
    ...FEEDS.map((feed) => ({
      id: feed.id,
      outlet: feed.outlet,
      desk: feed.desk,
      custom: false,
    })),
    ...settings.customFeeds.map((feed) => ({
      id: feed.id,
      outlet: feed.outlet,
      desk: feed.desk,
      custom: true,
    })),
  ];

  function toggle(id: string, enabled: boolean) {
    const next = enabled
      ? settings.disabledFeeds.filter((item) => item !== id)
      : [...settings.disabledFeeds, id];
    onChange({ disabledFeeds: next });
  }

  function remove(id: string) {
    onChange({
      customFeeds: settings.customFeeds.filter((feed) => feed.id !== id),
      disabledFeeds: settings.disabledFeeds.filter((item) => item !== id),
    });
  }

  function status(row: Row): string {
    if (off.has(row.id)) return t(ui, "srcOff");
    const source = byId.get(row.id);
    if (!source) return "";
    return source.ok
      ? t(ui, "headlines", { count: source.items, ms: source.ms })
      : sourceError(source.error ?? "", ui);
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    if (settings.customFeeds.length >= MAX_CUSTOM_FEEDS) {
      setMessage(t(ui, "srcFull", { max: MAX_CUSTOM_FEEDS }));
      return;
    }
    const clean = customFeedUrl(url);
    if (!clean) {
      setMessage(t(ui, "srcBadUrl"));
      return;
    }
    if (
      FEEDS.some((feed) => feed.url === clean) ||
      settings.customFeeds.some((feed) => feed.url === clean)
    ) {
      setMessage(t(ui, "srcDuplicate"));
      return;
    }
    if (!inDesktop()) {
      setMessage(t(ui, "srcOutside"));
      return;
    }
    const feed: CustomFeed = {
      id: `custom-${fnv1a(clean)}`,
      outlet: (
        name.trim() || new URL(clean).hostname.replace(/^www\./, "")
      ).slice(0, 60),
      url: clean,
      desk,
      language,
    };
    setBusy(true);
    try {
      const [got] = await fetchFeeds([clean]);
      if (!got || got.error || got.body == null) {
        setMessage(
          t(ui, "srcUnreachable", {
            error: sourceError(got?.error ?? "Flux injoignable", ui),
          }),
        );
        return;
      }
      if (!looksLikeFeed(got.body)) {
        setMessage(t(ui, "srcNotFeed"));
        return;
      }
      let count: number;
      try {
        count = parseFeed(got.body, customToConfig(feed), Date.now()).length;
      } catch {
        setMessage(t(ui, "srcNotFeed"));
        return;
      }
      onChange({ customFeeds: [...settings.customFeeds, feed] });
      setMessage(t(ui, "srcAdded", { name: feed.outlet, count }));
      setUrl("");
      setName("");
    } catch {
      setMessage(
        t(ui, "srcUnreachable", { error: sourceError("Flux injoignable", ui) }),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="note">{t(ui, "srcHint")}</p>
      <ul className="health-list">
        {rows.map((row) => (
          <li key={row.id}>
            <label className="check">
              <input
                type="checkbox"
                checked={!off.has(row.id)}
                onChange={(event) => toggle(row.id, event.target.checked)}
              />
              <strong>{row.outlet}</strong>
            </label>{" "}
            <span className="note">
              {deskLabel(row.desk, ui)}
              {row.custom ? ` · ${t(ui, "srcCustom")}` : ""}
              {status(row) ? ` · ${status(row)}` : ""}
            </span>
            {row.custom ? (
              <>
                {" "}
                <button type="button" onClick={() => remove(row.id)}>
                  {t(ui, "srcRemove")}
                </button>
              </>
            ) : null}
          </li>
        ))}
      </ul>
      <form className="add-source" onSubmit={(event) => void add(event)}>
        <p className="side-label">{t(ui, "srcAddTitle")}</p>
        <p className="note">{t(ui, "srcAddHint", { max: MAX_CUSTOM_FEEDS })}</p>
        <p>
          <label>
            {t(ui, "srcUrl")}
            <input
              type="url"
              required
              maxLength={500}
              placeholder="https://"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            {t(ui, "srcName")}
            <input
              type="text"
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            {t(ui, "srcDesk")}
            <select
              value={desk}
              onChange={(event) => setDesk(event.target.value as DeskId)}
            >
              {DESK_CHOICES.map((choice) => (
                <option key={choice} value={choice}>
                  {deskLabel(choice, ui)}
                </option>
              ))}
            </select>
          </label>
        </p>
        <p>
          <label>
            {t(ui, "srcLang")}
            <select
              value={language}
              onChange={(event) =>
                setLanguage(event.target.value as FeedLanguage)
              }
            >
              {LANGUAGE_CHOICES.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {t(ui, choice.key)}
                </option>
              ))}
            </select>
          </label>
        </p>
        <button type="submit" disabled={busy}>
          {busy ? t(ui, "srcTesting") : t(ui, "srcAdd")}
        </button>
        {message ? (
          <p className="note" role="status">
            {message}
          </p>
        ) : null}
      </form>
    </>
  );
}
