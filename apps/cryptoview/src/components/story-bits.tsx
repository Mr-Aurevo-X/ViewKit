// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/components/i18n-provider";
import { categoryLabel, deskLabel, kindLabel, t } from "@/i18n";
import { actorById } from "@/lib/actors";
import { independentSources } from "@viewkit/core";
import { ACTOR_BLURB_EN } from "@/i18n/copy-en";
import { formatMoment, languageLabel } from "@/lib/format";
import type { Story } from "@/lib/types";

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  );
}

export function actorBlurb(id: string, blurb: string, ui: "fr" | "en"): string {
  if (ui === "en") return ACTOR_BLURB_EN[id] ?? blurb;
  return blurb;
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
  const { ui, phrase } = useI18n();
  const title = phrase(story.title, story.language);
  const summary = phrase(story.summary, story.language);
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
    >
      <div className="pills">
        {story.verification === "cross_checked" ? (
          <span className="pill ok">{t(ui, "crossChecked", { count: independentSources(story.sources) })}</span>
        ) : (
          <span className="pill warn">{t(ui, "singleSource")}</span>
        )}
        <span className="pill quiet">{categoryLabel(story.category, ui)}</span>
      </div>
      <h2>{title}</h2>
      {summary ? <p className="summary">{summary}</p> : null}
      <p className="meta">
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
}: {
  story: Story;
  followed: boolean;
  onBack: () => void;
  onFollow: (story: Story) => void;
}) {
  const { ui, phrase } = useI18n();
  const actors = story.actors.map((id) => actorById(id)?.name ?? id);
  const title = phrase(story.title, story.language);
  const summary = phrase(story.summary, story.language);
  const translated = title !== story.title || (Boolean(story.summary) && summary !== story.summary);
  const [method, setMethod] = useState(false);
  return (
    <article>
      <button type="button" className="back" onClick={onBack}>
        {t(ui, "back")}
      </button>
      <div className="kicker">
        <span>{story.desks.map((desk) => deskLabel(desk, ui)).join(" · ")}</span>
        <span>{categoryLabel(story.category, ui)}</span>
        {story.verification === "cross_checked" ? (
          <span className="pill ok">{t(ui, "crossChecked", { count: independentSources(story.sources) })}</span>
        ) : (
          <span className="flag warn">{t(ui, "singleSource")}</span>
        )}
      </div>
      <h2 className="edition-title">{title}</h2>
      <p className="note">
        {formatMoment(story.publishedAt, ui)} · {t(ui, "brussels")}
      </p>
      {story.summary ? <p className="summary">{summary}</p> : <p className="summary">{t(ui, "noExcerpt")}</p>}
      <p className="note">
        {translated
          ? t(ui, "excerptTranslated", { lang: languageLabel(story.language), outlet: story.summaryOutlet })
          : t(ui, "excerptNote", { outlet: story.summaryOutlet })}
      </p>
      {translated ? (
        <>
          <h3>{t(ui, "original")}</h3>
          <p className="summary">{story.title}</p>
          {story.summary ? <p className="summary">{story.summary}</p> : null}
        </>
      ) : null}
      {actors.length > 0 ? <p>{t(ui, "actorsCitedLine", { names: actors.join(", ") })}</p> : null}
      <h3>{t(ui, "sources")}</h3>
      <ul className="health-list">
        {story.sources.map((source) => (
          <li key={source.url}>
            <ExternalLink href={source.url}>{phrase(source.title, source.language)}</ExternalLink>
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
