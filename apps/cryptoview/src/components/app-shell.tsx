// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { I18nProvider } from "@/components/i18n-provider";
import { noticeText, t, type MessageKey } from "@/i18n";
import { actorById } from "@/lib/actors";
import { selectStories } from "@viewkit/core";
import { formatEditionHeadline, formatMoment } from "@/lib/format";
import { activeFeeds, feedsKey } from "@/lib/feeds";
import { readerFeeds, setStoryId, updateSettings, useReaderSettings, useStoryId } from "@/lib/reader-store";
import type { DeskId, ReaderSettings, Story, ViewId, WirePayload } from "@/lib/types";
import { loadWire, newStoryCount } from "@/lib/wire";
import { checkUpdate, onAndroid, type UpdateInfo } from "@/lib/desktop";
import { MarketsView } from "./markets-view";
import { ProsView } from "./pros-view";
import { SheetsView } from "./sheets-view";
import {
  Actors,
  Charter,
  Follows,
  GlossaryView,
  Journal,
  Rail,
  SettingsView,
  Sidebar,
  Week,
} from "./reader-panels";
import { StoryDetail } from "./story-bits";
import { TitleBar } from "./title-bar";
import { APP_VERSION } from "@/lib/appVersion";

/** La recherche du filtre porte aussi sur le nom des acteurs. */
const FILTER_OPTIONS = { actorName: (id: string) => actorById(id)?.name };

const PRIMARY: { id: ViewId; label: MessageKey }[] = [
  { id: "journal", label: "navJournal" },
  { id: "cours", label: "navMarkets" },
  { id: "fiches", label: "navSheets" },
  { id: "pros", label: "navPros" },
];

const MORE: { id: ViewId; label: MessageKey }[] = [
  { id: "semaine", label: "navWeek" },
  { id: "acteurs", label: "navActors" },
  { id: "suivis", label: "navFollows" },
  { id: "glossaire", label: "navGlossary" },
  { id: "charte", label: "navCharter" },
  { id: "reglages", label: "navSettings" },
];

const NAV = [...PRIMARY, ...MORE];

/** Relecture des flux en arrière-plan quand la dernière lecture a plus de dix minutes. */
const AUTO_MS = 10 * 60 * 1000;

function viewName(view: ViewId, ui: ReaderSettings["ui"]): string {
  const item = NAV.find((entry) => entry.id === view);
  return t(ui, item?.label ?? "navJournal");
}

function editionPlace(view: ViewId, desk: ReaderSettings["desk"], ui: ReaderSettings["ui"]): string {
  if (view !== "journal") return viewName(view, ui);
  switch (desk) {
    case "une":
      return t(ui, "editionFront");
    case "marches":
      return t(ui, "editionMarkets");
    case "bitcoin":
      return t(ui, "editionBitcoin");
    case "altcoins":
      return t(ui, "editionAltcoins");
    case "regulation":
      return t(ui, "editionRegulation");
    case "analyses":
      return t(ui, "navPros");
    default: {
      const neverDesk: never = desk;
      return neverDesk;
    }
  }
}

function storiesForDesk(stories: Story[], desk: ReaderSettings["desk"]): Story[] {
  if (desk === "une") return stories;
  const selected: DeskId = desk;
  return stories.filter((story) => story.desks.includes(selected));
}

function isPayload(value: unknown): value is WirePayload {
  if (!value || typeof value !== "object") return false;
  const payload = value as WirePayload;
  return Array.isArray(payload.stories) && Array.isArray(payload.health) && typeof payload.fetchedAt === "string";
}

export function AppShell({ initial }: { initial: WirePayload }) {
  const [wire, setWire] = useState(initial);
  const settings = useReaderSettings();
  const storyId = useStoryId();
  const [freshOpen, setFreshOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<WirePayload | null>(null);
  const [update, setUpdate] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      checkUpdate(false)
        .then((info) => {
          if (info?.newer) setUpdate(info);
        })
        .catch(() => undefined);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);
  const wireRef = useRef(wire);
  wireRef.current = wire;

  // Une source coupée, rouverte ou ajoutée : relire le journal avec le nouveau jeu de sources.
  const feeds = activeFeeds(settings.disabledFeeds, settings.customFeeds);
  const sourceKey = feedsKey(feeds);
  const lastSourceKey = useRef(sourceKey);
  useEffect(() => {
    if (sourceKey === lastSourceKey.current) return;
    const timer = window.setTimeout(() => {
      lastSourceKey.current = sourceKey;
      void refresh();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [sourceKey]);

  useEffect(() => {
    let busy = false;
    let lastTry = Date.now();
    const check = async () => {
      if (busy) return;
      const current = wireRef.current;
      if (Date.now() - Date.parse(current.fetchedAt) < AUTO_MS || Date.now() - lastTry < AUTO_MS) return;
      busy = true;
      lastTry = Date.now();
      try {
        const payload = await loadWire(false, readerFeeds());
        if (!isPayload(payload) || payload.fetchedAt === current.fetchedAt) return;
        if (newStoryCount(current, payload) === 0) {
          setWire(payload);
      setPending(null);
          setPending(null);
        } else {
          setPending(payload);
        }
      } catch {
        // La relecture automatique est silencieuse : le journal affiché reste valable.
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(() => void check(), 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  // Une autre rubrique s'ouvre en haut de page, pas à la hauteur où l'on avait défilé.
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    pageRef.current?.scrollTo(0, 0);
  }, [settings.view]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "/" && document.activeElement?.tagName !== "INPUT") {
        event.preventDefault();
        document.getElementById("search")?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !document.getElementById("nav-more")?.contains(target)) setMoreOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [moreOpen]);

  const patch = (next: Partial<ReaderSettings>) => updateSettings(next);
  const windowed = selectStories(wire.stories, { ...settings, category: null, desk: "une" }, FILTER_OPTIONS);
  const pool = storiesForDesk(windowed, settings.desk);
  const visible = settings.category ? pool.filter((story) => story.category === settings.category) : pool;
  const week = selectStories(wire.stories, { ...settings, days: 7, category: null }, FILTER_OPTIONS);
  const openStory = wire.stories.find((story) => story.id === storyId) ?? null;
  const followIds = useMemo(() => new Set(settings.follows.map((follow) => follow.id)), [settings.follows]);

  function open(id: string) {
    setStoryId(id);
    patch({
      view: "journal",
      read: settings.read.includes(id) ? settings.read : [...settings.read, id].slice(-500),
    });
  }

  function closeStory() {
    setStoryId(null);
  }

  function toggleFollow(story: Story) {
    const exists = settings.follows.some((follow) => follow.id === story.id);
    patch({
      follows: exists
        ? settings.follows.filter((follow) => follow.id !== story.id)
        : [{ id: story.id, title: story.title, sources: story.sources.length }, ...settings.follows].slice(0, 200),
    });
  }

  async function refresh() {
    setRefreshing(true);
    setError(null);
    try {
      const payload = await loadWire(true, readerFeeds());
      if (!isPayload(payload)) throw new Error("flux");
      setWire(payload);
    } catch {
      setError(t(settings.ui, "updateFailed"));
    } finally {
      setRefreshing(false);
    }
  }

  const actorName = settings.actor ? actorById(settings.actor)?.name ?? settings.actor : null;

  function openView(id: ViewId) {
    const leaveFilters = id === "charte" || id === "reglages" || id === "glossaire" || id === "suivis";
    patch({
      view: id,
      ...(leaveFilters ? { actor: null, category: null } : {}),
    });
    if (id !== "journal") setStoryId(null);
    setMoreOpen(false);
  }

  let body: ReactNode;
  switch (settings.view) {
    case "journal":
      body = openStory ? (
        <StoryDetail story={openStory} followed={followIds.has(openStory.id)} onBack={closeStory} onFollow={toggleFollow} />
      ) : (
        <Journal
          stories={visible}
          desk={settings.desk}
          followed={followIds}
          onOpen={open}
          onFollow={toggleFollow}
          onDesk={(desk) => patch({ desk, category: null, view: "journal" })}
        />
      );
      break;
    case "semaine":
      body = <Week stories={week} onOpen={open} />;
      break;
    case "acteurs":
      body = (
        <Actors
          stories={selectStories(wire.stories, { ...settings, actor: null, category: null }, FILTER_OPTIONS)}
          selected={settings.actor}
          onSelect={(actor) => patch({ actor, view: actor ? "journal" : "acteurs" })}
        />
      );
      break;
    case "suivis":
      body = (
        <Follows
          stories={wire.stories}
          follows={settings.follows}
          onOpen={open}
          onClear={(id) => patch({ follows: settings.follows.filter((follow) => follow.id !== id) })}
        />
      );
      break;
    case "glossaire":
      body = <GlossaryView query={settings.query} />;
      break;
    case "cours":
      body = (
        <MarketsView
          watch={settings.watch}
          onToggleWatch={(id) =>
            patch({ watch: settings.watch.includes(id) ? settings.watch.filter((item) => item !== id) : [...settings.watch, id].slice(0, 50) })
          }
          onOpen={(coin) => patch({ coin, view: "fiches" })}
        />
      );
      break;
    case "fiches":
      body = (
        <SheetsView
          coin={settings.coin}
          stories={wire.stories}
          onCoin={(coin) => patch({ coin })}
          onOpenStory={open}
        />
      );
      break;
    case "pros":
      body = <ProsView items={wire.analyses ?? []} health={wire.health} feeds={feeds} />;
      break;
    case "charte":
      body = <Charter />;
      break;
    case "reglages":
      body = (
        <SettingsView
          settings={settings}
          health={wire.health}
          onChange={patch}
          onRefresh={() => void refresh()}
          refreshing={refreshing}
        />
      );
      break;
    default: {
      const neverView: never = settings.view;
      body = neverView;
    }
  }

  const ui = settings.ui;
  const translationPool =
    settings.view === "semaine" ? week : settings.view === "suivis" ? wire.stories.filter((story) => followIds.has(story.id)) : visible;
  const analysisItems =
    settings.view === "pros"
      ? (wire.analyses ?? []).slice(0, 30).flatMap((item) => [
          { text: item.title, from: item.language },
          { text: item.summary, from: item.language },
        ])
      : [];
  const translationItems = [...translationPool.slice(0, 36), ...(openStory ? [openStory] : [])].flatMap((story) => {
    const rows = [
      { text: story.title, from: story.language },
      { text: story.summary, from: story.language },
    ];
    if (openStory?.id === story.id) {
      for (const source of story.sources.slice(0, 8)) rows.push({ text: source.title, from: source.language });
    }
    return rows;
  }).concat(analysisItems);
  const shownNotice = noticeText(wire.notice, ui);

  const moreCurrent = MORE.some((item) => item.id === settings.view);
  const solo = settings.view === "cours" || settings.view === "fiches" || settings.view === "pros";

  return (
    <I18nProvider ui={ui} items={translationItems} fetchedAt={wire.fetchedAt}>
    <>
      <div className="app" ref={pageRef}>
      <a className="skip" href="#contenu">
        {t(ui, "skip")}
      </a>
      {onAndroid() ? null : <TitleBar view={viewName(settings.view, ui)} ui={ui} />}
      {/* Sur téléphone, l'en-tête défile avec la page au lieu de rester figé. */}
      <header className="masthead" style={onAndroid() ? { position: "static" } : undefined}>
        <div className="masthead-inner">
          <div className="nameplate">
            <p className="eyebrow">{t(ui, "eyebrow")}</p>
            <h1>
              CryptoView <span className="app-version">v{APP_VERSION}</span>
            </h1>
          </div>
          <form
            className="search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              patch({ view: settings.view === "glossaire" ? "glossaire" : "journal" });
              setStoryId(null);
            }}
          >
            <label className="sr-only" htmlFor="search">
              {t(ui, "searchLabel")}
            </label>
            <span className="search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              id="search"
              value={settings.query}
              placeholder={t(ui, "searchPlaceholder")}
              onChange={(event) => patch({ query: event.target.value.slice(0, 160) })}
            />
          </form>
          <div className="header-tools">
            <label className="compact-field">
              <span className="sr-only">{t(ui, "uiLanguage")}</span>
              <select
                className="compact-select"
                value={ui}
                onChange={(event) => patch({ ui: event.target.value === "en" ? "en" : "fr" })}
              >
                <option value="fr">{t(ui, "uiOptionFr")}</option>
                <option value="en">{t(ui, "uiOptionEn")}</option>
              </select>
            </label>
            <div className="pop-anchor">
              <button type="button" className="fresh-pill" aria-expanded={freshOpen} onClick={() => setFreshOpen((open) => !open)}>
                <span className={wire.stale ? "fresh-dot" : "fresh-dot live"} />
                {wire.stale ? t(ui, "cache") : t(ui, "live")}
                <span>· {formatMoment(wire.fetchedAt, ui)}</span>
              </button>
              {freshOpen ? (
                <div className="header-pop">
                  <p>{t(ui, "lastRead", { when: formatMoment(wire.fetchedAt, ui) })}</p>
                  <p>{shownNotice ?? t(ui, "allSourcesOk")}</p>
                  <p>{t(ui, "subjectsWindow", { count: wire.stories.length, days: wire.windowDays })}</p>
                  <button type="button" onClick={() => void refresh()} disabled={refreshing}>
                    {refreshing ? t(ui, "reading") : t(ui, "refresh")}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <nav className="sections" aria-label={t(ui, "sections")}>
          <div className="sections-main">
            {PRIMARY.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={settings.view === item.id ? "page" : undefined}
                onClick={() => openView(item.id)}
              >
                {t(ui, item.label)}
              </button>
            ))}
          </div>
          <div className="nav-more" id="nav-more">
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              aria-current={moreCurrent ? "page" : undefined}
              onClick={() => setMoreOpen((open) => !open)}
            >
              {t(ui, "navMore")}
            </button>
            {moreOpen ? (
              <div className="nav-menu" role="menu">
                {MORE.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={settings.view === item.id ? "page" : undefined}
                    onClick={() => openView(item.id)}
                  >
                    {t(ui, item.label)}
                    {item.id === "suivis" && settings.follows.length > 0 ? ` ${settings.follows.length}` : ""}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </nav>
      </header>
      {shownNotice ? <p className={wire.stale ? "banner warn" : "banner"}>{shownNotice}</p> : null}
      {error ? <p className="banner warn">{error}</p> : null}
      {update?.newer && update.url ? (
        <p className="banner fresh">
          {t(ui, "updAvailable", { latest: update.latest ?? "", current: update.current })}{" "}
          <a className="banner-link" href={update.url} target="_blank" rel="noreferrer noopener">
            {t(ui, "updDownload")}
          </a>{" "}
          <button type="button" onClick={() => setUpdate(null)}>
            {t(ui, "updLater")}
          </button>
        </p>
      ) : null}
      {pending ? (
        <p className="banner fresh">
          {t(ui, newStoryCount(wire, pending) > 1 ? "freshMany" : "freshOne", { count: newStoryCount(wire, pending) })}{" "}
          <button
            type="button"
            onClick={() => {
              setWire(pending);
              setPending(null);
            }}
          >
            {t(ui, "freshShow")}
          </button>
        </p>
      ) : null}
      <div className={solo ? "shell solo" : "shell"}>
        {solo ? null : <Sidebar
          desk={settings.desk}
          category={settings.category}
          stories={windowed}
          onCategory={(category) => {
            patch({ category, view: "journal" });
            setStoryId(null);
          }}
          onDesk={(desk) => {
            patch({ desk, category: null, view: "journal" });
            setStoryId(null);
          }}
        />}
          <main id="contenu">
          {openStory || settings.view === "charte" ? null : (
            <div className="edition-head">
              <h2 className="edition-title">
                {settings.view === "journal" && settings.query
                  ? t(ui, "results")
                  : formatEditionHeadline(editionPlace(settings.view, settings.desk, ui), ui)}
              </h2>
              {settings.view === "journal" && !openStory ? (
                <details className="journal-tools">
                  <summary>{t(ui, "tools")}</summary>
                  <div className="journal-tools-panel">
                    <div className="filters" role="group" aria-label={t(ui, "daysShown")}>
                      {([3, 7, 14] as const).map((days) => (
                        <button
                          key={days}
                          type="button"
                          aria-pressed={settings.days === days}
                          onClick={() => patch({ days })}
                        >
                          {days === 3 ? t(ui, "days3") : days === 7 ? t(ui, "days7") : t(ui, "days14")}
                        </button>
                      ))}
                    </div>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={settings.essential}
                        onChange={(event) => patch({ essential: event.target.checked })}
                      />
                      {t(ui, "essential")}
                    </label>
                  </div>
                </details>
              ) : null}
            </div>
          )}
          {openStory || !(settings.actor || settings.query || settings.category) ? null : (
            <p className="story-actions">
              {actorName ? <span>{t(ui, "actorLine", { name: actorName })}</span> : null}
              {settings.query ? <span>{t(ui, "searchLine", { query: settings.query })}</span> : null}
              <button type="button" onClick={() => patch({ actor: null, query: "", category: null })}>
                {t(ui, "clearFilters")}
              </button>
            </p>
          )}
          {settings.view === "journal" && !openStory ? (
            <p className="lede">
              {settings.desk === "une" ? t(ui, "ledeFront") : t(ui, "ledeDesk")}
            </p>
          ) : null}
          {body}
        </main>
        {solo ? null : <Rail
          stories={visible}
          health={wire.health}
          onActor={(actor) => {
            patch({ actor, view: "journal", category: null });
            setStoryId(null);
          }}
          onOpen={open}
        />}
      </div>
      <footer className="colophon">
        <p>
          {t(ui, "footer")} {t(ui, "footerCopyright")}
        </p>
        <button type="button" onClick={() => patch({ view: "charte" })}>
          {t(ui, "navCharter")}
        </button>
      </footer>
      </div>
      <div className="void-frame" aria-hidden="true">
        <div className="void-frame-line" />
      </div>
    </>
    </I18nProvider>
  );
}
