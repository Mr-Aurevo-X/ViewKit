/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

"use client";

import { SOURCE_URL } from "@viewkit/core";
import { useI18n } from "@/components/i18n-provider";
import { categoryLabel, deskLabel, glossaryTopic, t } from "@/i18n";
import { APP_VERSION } from "@/lib/appVersion";
import { DESKS, categoriesFor } from "@/lib/desks";
import { formatMoment } from "@/lib/format";
import { GLOSSARY } from "@/lib/glossary";
import { sourceRows } from "@/lib/rights";
import { UPDATE_EVERY, type UpdateEvery, type UpdatePhase } from "@/lib/updates";
import type { FeedLanguage, ReaderSettings, SourceHealth, Story, ThemeId, UiLang } from "@/lib/types";
import { SourcesSettings } from "./sources-settings";
import { StoryCard } from "./story-bits";
import { isAndroid, isLinux } from "@/lib/platform";

export function Journal({
  stories,
  desk,
  followed,
  onOpen,
  onFollow,
  onDesk,
}: {
  stories: Story[];
  desk: ReaderSettings["desk"];
  followed: Set<string>;
  onOpen: (id: string) => void;
  onFollow: (story: Story) => void;
  onDesk: (desk: ReaderSettings["desk"]) => void;
}) {
  const { ui } = useI18n();
  if (stories.length === 0) {
    return <p className="empty">{t(ui, "emptyJournal")}</p>;
  }
  if (desk !== "une") {
    return (
      <div>
        {stories.map((story, index) => (
          <StoryCard
            key={story.id}
            story={story}
            lead={index === 0}
            followed={followed.has(story.id)}
            onOpen={onOpen}
            onFollow={onFollow}
          />
        ))}
      </div>
    );
  }
  const hero = stories[0];
  const placed = new Set<string>(hero ? [hero.id] : []);
  return (
    <div>
      {hero ? (
        <StoryCard
          story={hero}
          lead
          followed={followed.has(hero.id)}
          onOpen={onOpen}
          onFollow={onFollow}
        />
      ) : null}
      {DESKS.map((entry) => {
        const slice = stories.filter((story) => !placed.has(story.id) && story.desks.includes(entry.id)).slice(0, 4);
        for (const story of slice) placed.add(story.id);
        if (slice.length === 0) return null;
        return (
          <section className="desk-block" key={entry.id}>
            <h3>
              <span>{deskLabel(entry.id, ui)}</span>
              <button type="button" onClick={() => onDesk(entry.id)}>
                {t(ui, "wholeDesk")}
              </button>
            </h3>
            {slice.map((story) => (
              <StoryCard
                key={`${entry.id}-${story.id}`}
                story={story}
                followed={followed.has(story.id)}
                onOpen={onOpen}
                onFollow={onFollow}
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}

export function Follows({
  stories,
  follows,
  onOpen,
  onClear,
}: {
  stories: Story[];
  follows: ReaderSettings["follows"];
  onOpen: (id: string) => void;
  onClear: (id: string) => void;
}) {
  const { ui } = useI18n();
  if (follows.length === 0) return <p className="empty">{t(ui, "followsEmpty")}</p>;
  return (
    <ul className="follow-list">
      {follows.map((follow) => {
        const story = stories.find((item) => item.id === follow.id);
        const updated = story ? story.sources.length !== follow.sources || story.title !== follow.title : false;
        return (
          <li key={follow.id}>
            <button type="button" onClick={() => story && onOpen(story.id)}>
              <strong>{story ? story.title : follow.title}</strong>
            </button>
            <p className="note">
              {story ? t(ui, "inJournal", { count: story.sources.length }) : t(ui, "missingWindow")}
              {updated ? ` · ${t(ui, "updated")}` : ""}
            </p>
            <button type="button" onClick={() => onClear(follow.id)}>
              {t(ui, "remove")}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function GlossaryView({ query }: { query: string }) {
  const { ui } = useI18n();
  const needle = query.trim().toLowerCase();
  const entries = GLOSSARY.filter((entry) => {
    if (!needle) return true;
    const haystack = [...Object.values(entry.term), ...Object.values(entry.definition)].join(" ").toLowerCase();
    return haystack.includes(needle);
  });
  if (entries.length === 0) return <p className="empty">{t(ui, "glossaryEmpty")}</p>;
  return (
    <ul className="glossary-list">
      {entries.map((entry) => (
        <li key={entry.id}>
          <strong>{entry.term[ui]}</strong> <span className="note">{glossaryTopic(entry.topic, ui)}</span>
          <p>{entry.definition[ui]}</p>
        </li>
      ))}
    </ul>
  );
}

export function Charter() {
  const { ui } = useI18n();
  return (
    <article className="charter">
      <h2>{t(ui, "charterTitle")}</h2>
      <p>{t(ui, "charterIntro")}</p>
      <h3>{t(ui, "charterDesksTitle")}</h3>
      <p>{t(ui, "charterDesks")}</p>
      <h3>{t(ui, "charterExcerptsTitle")}</h3>
      <p>{t(ui, "charterExcerpts")}</p>
      <h3>{t(ui, "charterCrossTitle")}</h3>
      <p>{t(ui, "charterCross")}</p>
      <h3>{t(ui, "charterTranslateTitle")}</h3>
      <p>{t(ui, "charterTranslate")}</p>
      <h3>{t(ui, "charterMarketsTitle")}</h3>
      <p>{t(ui, "charterMarkets")}</p>
      <h3>{t(ui, "charterOutTitle")}</h3>
      <p>{t(ui, "charterOut")}</p>
      <h3>{t(ui, "charterSilentTitle")}</h3>
      <p>{t(ui, "charterSilent")}</p>
      <h3>{t(ui, "charterRightsTitle")}</h3>
      <p>{t(ui, "charterRights")}</p>
      <ul className="health-list">
        {sourceRows().map((row) => (
          <li key={row.id}>
            <a href={row.url} target="_blank" rel="noreferrer noopener">
              {row.name}
            </a>{" "}
            <span className="note">
              {row.desk ? deskLabel(row.desk, ui) : t(ui, "sourceService")} · {row.host}
            </span>
            <p className="note">{t(ui, row.terms)}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}

function updateText(update: UpdatePhase, ui: UiLang): string {
  switch (update.phase) {
    case "idle":
      return t(ui, "updateIdle");
    case "checking":
      return t(ui, "updateChecking");
    case "current":
      return t(ui, "updateCurrent", { version: update.version });
    case "available":
      return t(ui, "updateAvailable", { version: update.version });
    case "none":
      return t(ui, "updateNone");
    case "error":
      return t(ui, update.code === "invalid" ? "updateInvalid" : "updateError");
    default: {
      const neverPhase: never = update;
      return neverPhase;
    }
  }
}

export function SettingsView({
  settings,
  health,
  onChange,
  onRefresh,
  refreshing,
  update,
  onCheckUpdate,
}: {
  settings: ReaderSettings;
  health: SourceHealth[];
  onChange: (patch: Partial<ReaderSettings>) => void;
  onRefresh: () => void;
  refreshing: boolean;
  update: UpdatePhase;
  onCheckUpdate: () => void;
}) {
  const { ui } = useI18n();
  const themes: { id: ThemeId; label: string }[] = [
    { id: "void", label: t(ui, "themeVoid") },
    { id: "clair", label: t(ui, "themeLight") },
    { id: "journal", label: t(ui, "themePaper") },
  ];
  const languages: { id: FeedLanguage; label: string }[] = [
    { id: "fr", label: t(ui, "langFr") },
    { id: "nl", label: t(ui, "langNl") },
    { id: "de", label: t(ui, "langDe") },
    { id: "lb", label: t(ui, "langLb") },
    { id: "en", label: t(ui, "langEn") },
  ];
  return (
    <div className="settings">
      {isAndroid() ? (
        <p className="note">{t(ui, "appVersion", { version: APP_VERSION })}</p>
      ) : (
      <fieldset>
        <legend>{t(ui, "updateTitle")}</legend>
        <p className="note">{t(ui, "appVersion", { version: APP_VERSION })}</p>
        <p className="note" role="status">
          {updateText(update, ui)}
        </p>
        {update.phase === "available" && update.notes ? <p className="note">{update.notes}</p> : null}
        {update.phase === "available" ? (
          <p>
            <a href={update.page} target="_blank" rel="noreferrer noopener">
              {t(ui, "updateOpen", { version: update.version })}
            </a>
          </p>
        ) : null}
        <button type="button" onClick={onCheckUpdate} disabled={update.phase === "checking"}>
          {t(ui, "updateCheck")}
        </button>
        <label className="check">
          {t(ui, "updateEvery")}
          <select value={settings.updateEvery} onChange={(event) => onChange({ updateEvery: event.target.value as UpdateEvery })}>
            {UPDATE_EVERY.map((every) => (
              <option key={every} value={every}>
                {t(ui, `updateEvery_${every}`)}
              </option>
            ))}
          </select>
        </label>
        <p className="note">{t(ui, isLinux() ? "updateFlatpak" : "updateHint")}</p>
      </fieldset>
      )}
      <label>
        {t(ui, "uiLanguage")}
        <select value={settings.ui} onChange={(event) => onChange({ ui: asUiLang(event.target.value) })}>
          <option value="fr">{t(ui, "uiOptionFr")}</option>
          <option value="en">{t(ui, "uiOptionEn")}</option>
          <option value="nl">{t(ui, "uiOptionNl")}</option>
        </select>
      </label>
      <p className="note">{t(ui, "uiLanguageHint")}</p>
      <fieldset>
        <legend>{t(ui, "theme")}</legend>
        {themes.map((theme) => (
          <label className="check" key={theme.id}>
            <input
              type="radio"
              name="theme"
              checked={settings.theme === theme.id}
              onChange={() => onChange({ theme: theme.id })}
            />
            {theme.label}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>{t(ui, "window")}</legend>
        <label className="check">
          {t(ui, "daysShown")}
          <select
            value={settings.days}
            onChange={(event) => onChange({ days: Number(event.target.value) as ReaderSettings["days"] })}
          >
            <option value={3}>{t(ui, "days3")}</option>
            <option value={7}>{t(ui, "days7")}</option>
            <option value={14}>{t(ui, "days14")}</option>
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.essential}
            onChange={(event) => onChange({ essential: event.target.checked })}
          />
          {t(ui, "essential")}
        </label>
      </fieldset>
      <fieldset>
        <legend>{t(ui, "sourceLanguages")}</legend>
        <p className="note">{t(ui, "sourceLanguagesHint")}</p>
        {languages.map((language) => (
          <label className="check" key={language.id}>
            <input
              type="checkbox"
              checked={settings.languages.includes(language.id)}
              onChange={(event) => {
                const next = event.target.checked
                  ? [...settings.languages, language.id]
                  : settings.languages.filter((item) => item !== language.id);
                if (next.length > 0) onChange({ languages: next });
              }}
            />
            {language.label}
          </label>
        ))}
      </fieldset>
      <SourcesSettings settings={settings} health={health} onChange={onChange} onRefresh={onRefresh} refreshing={refreshing} />
      <fieldset>
        <legend>{t(ui, "legalTitle")}</legend>
        <p className="note">{t(ui, "aboutCopyright", { version: APP_VERSION })}</p>
        <p className="note">{t(ui, "legalCopyright")}</p>
        <p className="note">
          {t(ui, "legalSource")}{" "}
          <a href={SOURCE_URL} target="_blank" rel="noreferrer noopener">
            {SOURCE_URL.replace("https://", "")}
          </a>
        </p>
        <p className="note">{t(ui, "legalContent")}</p>
        <p className="note">{t(ui, "legalThirdParty")}</p>
      </fieldset>
    </div>
  );
}

export function Sidebar({
  desk,
  category,
  stories,
  onCategory,
  onDesk,
}: {
  desk: ReaderSettings["desk"];
  category: string | null;
  stories: Story[];
  onCategory: (category: string | null) => void;
  onDesk: (desk: ReaderSettings["desk"]) => void;
}) {
  const { ui } = useI18n();
  return (
    <aside className="sidebar">
      <p className="side-label">{desk === "une" ? t(ui, "desks") : t(ui, "categories")}</p>
      <ul className="category-list">
        <li>
          <button type="button" aria-pressed={desk === "une" && category === null} onClick={() => onDesk("une")}>
            {t(ui, "allDesks")} <em>{stories.length}</em>
          </button>
        </li>
        {DESKS.map((entry) => {
          const count = stories.filter((story) => story.desks.includes(entry.id)).length;
          if (count === 0) return null;
          return (
            <li key={entry.id}>
              <button type="button" aria-pressed={desk === entry.id && category === null} onClick={() => onDesk(entry.id)}>
                {deskLabel(entry.id, ui)} <em>{count}</em>
              </button>
            </li>
          );
        })}
        {desk !== "une"
          ? categoriesFor().map((item) => {
              const count = stories.filter((story) => story.category === item.id).length;
              if (count === 0) return null;
              return (
                <li key={item.id}>
                  <button type="button" aria-pressed={category === item.id} onClick={() => onCategory(item.id)}>
                    {categoryLabel(item.id, ui)} <em>{count}</em>
                  </button>
                </li>
              );
            })
          : null}
      </ul>
    </aside>
  );
}

export function Rail({
  stories,
  health,
  onOpen,
}: {
  stories: Story[];
  health: SourceHealth[];
  onOpen: (id: string) => void;
}) {
  const { ui } = useI18n();
  const silent = health.filter((source) => !source.ok);
  const important = stories.filter((story) => story.importance === "important").slice(0, 3);
  const ready = health.filter((source) => source.ok).length;
  return (
    <aside className="rail">
      <p className="side-label">{t(ui, "toFollow")}</p>
      <ul className="plain-list">
        {important.map((story) => (
          <li key={story.id}>
            <button type="button" className="panel-card" onClick={() => onOpen(story.id)}>
              <strong lang={story.language}>{story.title}</strong>
              <span className="note">{formatMoment(story.publishedAt, ui)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="side-label">{t(ui, "sources")}</p>
      <p className="note">
        {t(ui, "feedsRead", { count: ready })}
        {silent.length > 0 ? ` · ${t(ui, "silentFeeds", { count: silent.length })}` : ""}.
      </p>
      <p className="note">{t(ui, "emptyRubrics")}</p>
    </aside>
  );
}

export function asUiLang(value: string): UiLang {
  return value === "en" || value === "nl" ? value : "fr";
}
