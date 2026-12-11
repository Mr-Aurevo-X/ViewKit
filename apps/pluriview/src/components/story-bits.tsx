/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/components/i18n-provider";
import { categoryLabel, deskLabel, kindLabel, languageName, t } from "@/i18n";
import { formatMoment, languageLabel } from "@/lib/format";
import type { Story } from "@/lib/types";

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  );
}

export function MethodDialog({ onClose }: { onClose: () => void }) {
  const { ui } = useI18n();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="scrim" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="method-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="method-title">{t(ui, "methodTitle")}</h2>
        <p>{t(ui, "methodP1")}</p>
        <p>{t(ui, "methodP2")}</p>
        <p>{t(ui, "methodP3")}</p>
        <button type="button" onClick={onClose}>
          {t(ui, "close")}
        </button>
      </div>
    </div>
  );
}

export function StoryCard({
  story,
  lead = false,
  followed,
  onOpen,
  onFollow,
}: {
  story: Story;
  lead?: boolean;
  followed: boolean;
  onOpen: (id: string) => void;
  onFollow: (story: Story) => void;
}) {
  const { ui } = useI18n();
  return (
    <article
      className={lead ? "story story-lead" : "story"}
      onClick={() => onOpen(story.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(story.id);
        }
      }}
      tabIndex={0}
      lang={story.language}
    >
      <div className="pills">
        {story.verification === "cross_checked" ? (
          <span className="pill ok">{t(ui, "crossChecked", { count: story.sources.length })}</span>
        ) : (
          <span className="pill warn">{t(ui, "singleSource")}</span>
        )}
        <span className="pill quiet">{deskLabel(story.desks[0] ?? "world", ui)}</span>
        {story.language !== ui ? <span className="pill quiet">{languageLabel(story.language)}</span> : null}
      </div>
      <h2>{story.title}</h2>
      {story.summary ? <p className="summary">{story.summary}</p> : null}
      <p className="meta">
        <span>{story.summaryOutlet}</span> ·{" "}
        <time dateTime={story.publishedAt}>
          {t(ui, "writtenOn")} {formatMoment(story.publishedAt, ui)}
        </time>
      </p>
      <p className="story-actions">
        <button
          type="button"
          aria-pressed={followed}
          onClick={(event) => {
            event.stopPropagation();
            onFollow(story);
          }}
        >
          {followed ? t(ui, "following") : t(ui, "follow")}
        </button>
      </p>
    </article>
  );
}

export function StoryDetail({
  story,
  followed,
  onBack,
  onFollow,
  extra,
}: {
  story: Story;
  followed: boolean;
  onBack: () => void;
  onFollow: (story: Story) => void;
  extra?: ReactNode;
}) {
  const { ui, translation, translate } = useI18n();
  const [method, setMethod] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const foreign = story.language !== ui;
  const title = translation(story.title, story.language);
  const summary = story.summary ? translation(story.summary, story.language) : null;
  const translated = Boolean(title || summary);

  async function askTranslation() {
    setState("busy");
    const ok = await translate([
      { text: story.title, from: story.language },
      ...(story.summary ? [{ text: story.summary, from: story.language }] : []),
    ]);
    setState(ok ? "idle" : "failed");
  }

  return (
    <article>
      <button type="button" className="back" onClick={onBack}>
        {t(ui, "back")}
      </button>
      <div className="kicker">
        <span>{story.desks.map((desk) => deskLabel(desk, ui)).join(" · ")}</span>
        <span>{categoryLabel(story.category, ui)}</span>
        {story.verification === "cross_checked" ? (
          <span className="pill ok">{t(ui, "crossChecked", { count: story.sources.length })}</span>
        ) : (
          <span className="flag warn">{t(ui, "singleSource")}</span>
        )}
      </div>
      <h2 className="edition-title" lang={story.language}>
        {story.title}
      </h2>
      <p className="note">
        {formatMoment(story.publishedAt, ui)} · {t(ui, "brussels")}
      </p>
      {story.summary ? (
        <p className="summary" lang={story.language}>
          {story.summary}
        </p>
      ) : (
        <p className="summary">{t(ui, "noExcerpt")}</p>
      )}
      <p className="note">{t(ui, "excerptNote", { outlet: story.summaryOutlet })}</p>
      {foreign && !translated ? (
        <p className="story-actions">
          <button type="button" onClick={() => void askTranslation()} disabled={state === "busy"}>
            {state === "busy" ? t(ui, "translating") : t(ui, "translate")}
          </button>
          {state === "failed" ? <span className="note">{t(ui, "translationFailed")}</span> : null}
        </p>
      ) : null}
      {translated ? (
        <section className="translation">
          <p className="note">
            {t(ui, "translationLabel", { from: languageName(story.language, ui), to: languageName(ui, ui) })}
          </p>
          {title ? <p className="summary">{title}</p> : null}
          {summary ? <p className="summary">{summary}</p> : null}
        </section>
      ) : null}
      {extra}
      <h3>{t(ui, "sources")}</h3>
      <ul className="health-list">
        {story.sources.map((source) => (
          <li key={source.url}>
            <ExternalLink href={source.url}>
              <span lang={source.language}>{source.title}</span>
            </ExternalLink>
            <p className="note">
              {source.outlet} · {kindLabel(source.kind, ui)} · {languageLabel(source.language)} · {formatMoment(source.publishedAt, ui)}
            </p>
          </li>
        ))}
      </ul>
      <p className="story-actions">
        <button type="button" aria-pressed={followed} onClick={() => onFollow(story)}>
          {followed ? t(ui, "following") : t(ui, "followStory")}
        </button>
        <button type="button" onClick={() => setMethod(true)}>
          {t(ui, "method")}
        </button>
        <ExternalLink href={story.url}>{t(ui, "openPrimary")}</ExternalLink>
      </p>
      {method ? <MethodDialog onClose={() => setMethod(false)} /> : null}
    </article>
  );
}
