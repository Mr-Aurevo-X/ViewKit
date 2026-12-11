/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { clusterItems } from "./cluster";
import { fetchFeeds, inDesktop, readCache, writeCache, type FeedResponse } from "./desktop";
import { FEEDS, feedsKey } from "./feeds";
import { looksLikeFeed, newestPublished, parseFeed } from "./rss";
import type { FeedConfig, SourceHealth, Story, WireItem, WirePayload } from "./types";

const TTL_MS = 10 * 60 * 1000;
const WINDOW_DAYS = 14;
const MAX_STORIES = 400;

export const NOTICE_OUTSIDE = "PluriView se lit dans sa fenêtre, sur cet ordinateur.";
export const NOTICE_STALE = "Lecture impossible. Dernière copie conservée.";
export const NOTICE_EMPTY_STALE = "Flux indisponibles. Dernière lecture conservée.";
export const NOTICE_NONE = "Aucune source n'a répondu.";

/** `key` : empreinte de la liste de flux lue. Un cache fait avec une autre liste n'est pas réutilisé. */
type CacheEntry = { at: number; key?: string; payload: WirePayload };

/** Ce dont le fil a besoin du monde extérieur. Remplaçable dans les tests. */
export type WireDeps = {
  feeds: FeedConfig[];
  desktop: boolean;
  now: () => number;
  fetchFeeds: (urls: string[]) => Promise<FeedResponse[]>;
  readDisk: () => Promise<string | null>;
  writeDisk: (json: string) => Promise<void>;
};

function defaultDeps(): WireDeps {
  return { feeds: FEEDS, desktop: inDesktop(), now: Date.now, fetchFeeds, readDisk: readCache, writeDisk: writeCache };
}

let memory: CacheEntry | null = null;

export type Pulled = { feed: FeedConfig; ok: boolean; status: number | null; error: string | null; ms: number; items: WireItem[]; newest: string | null };

function failed(feed: FeedConfig, error: string, status: number | null = null, ms = 0): Pulled {
  return { feed, ok: false, status, error, ms, items: [], newest: null };
}

/**
 * État d'une source après une lecture. Quand elle ne répond pas, la date de dernière lecture réussie
 * et celle du dernier article viennent de la lecture précédente : on sait depuis quand elle est muette.
 */
export function healthOf(pulled: Pulled, previous: SourceHealth | undefined, now: number): SourceHealth {
  const at = new Date(now).toISOString();
  return {
    id: pulled.feed.id,
    outlet: pulled.feed.outlet,
    desk: pulled.feed.desk,
    ok: pulled.ok,
    status: pulled.status,
    error: pulled.error,
    items: pulled.items.length,
    ms: pulled.ms,
    lastOk: pulled.ok ? at : (previous?.lastOk ?? null),
    newest: pulled.ok ? pulled.newest : (previous?.newest ?? null),
    custom: pulled.feed.id.startsWith("custom-"),
  };
}

function isEntry(value: unknown): value is CacheEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as CacheEntry;
  return typeof entry.at === "number" && Array.isArray(entry.payload?.stories) && Array.isArray(entry.payload?.health);
}

async function readEntry(deps: WireDeps): Promise<CacheEntry | null> {
  if (!deps.desktop) return null;
  try {
    const raw = await deps.readDisk();
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isEntry(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function writeEntry(deps: WireDeps, entry: CacheEntry): Promise<void> {
  if (!deps.desktop) return;
  try {
    await deps.writeDisk(JSON.stringify(entry));
  } catch {
    // Le cache disque est un confort. Le journal reste lisible sans lui.
  }
}

export async function pullAll(
  deps: WireDeps,
  now: number,
  previous: SourceHealth[] = [],
): Promise<{ health: SourceHealth; items: WireItem[] }[]> {
  const before = new Map(previous.map((source) => [source.id, source]));
  const done = (pulled: Pulled) => ({ health: healthOf(pulled, before.get(pulled.feed.id), now), items: pulled.items });
  if (!deps.desktop) return deps.feeds.map((feed) => done(failed(feed, "Hors de l'application")));
  if (deps.feeds.length === 0) return [];
  const bodies = await deps.fetchFeeds(deps.feeds.map((feed) => feed.url));
  const byUrl = new Map(bodies.map((body) => [body.url, body]));
  return deps.feeds.map((feed) => {
    const got = byUrl.get(feed.url);
    if (!got) return done(failed(feed, "Flux injoignable"));
    if (got.error || got.body == null) return done(failed(feed, got.error ?? "Flux injoignable", got.status, got.ms));
    if (!looksLikeFeed(got.body)) return done(failed(feed, "Réponse inattendue", got.status, got.ms));
    return done({
      feed,
      ok: true,
      status: got.status,
      error: null,
      ms: got.ms,
      items: parseFeed(got.body, feed, now),
      newest: newestPublished(got.body),
    });
  });
}

async function collect(deps: WireDeps, now: number, previous: SourceHealth[]): Promise<WirePayload> {
  const results = await pullAll(deps, now, previous);
  const items = results.flatMap((result) => result.items);
  const health = results
    .map((result) => result.health)
    .sort((left, right) => left.desk.localeCompare(right.desk) || left.outlet.localeCompare(right.outlet, "fr"));
  const stories = clusterItems(items).slice(0, MAX_STORIES);
  const silent = health.filter((source) => !source.ok).length;
  return {
    generatedAt: new Date(now).toISOString(),
    fetchedAt: new Date(now).toISOString(),
    stale: !deps.desktop,
    notice: !deps.desktop
      ? NOTICE_OUTSIDE
      : silent > 0
        ? `${silent} source${silent > 1 ? "s" : ""} muette${silent > 1 ? "s" : ""} sur ${health.length}.`
        : null,
    windowDays: WINDOW_DAYS,
    stories,
    health,
  };
}

function empty(now: number, notice: string): WirePayload {
  return {
    generatedAt: new Date(now).toISOString(),
    fetchedAt: new Date(now).toISOString(),
    stale: true,
    notice,
    windowDays: WINDOW_DAYS,
    stories: [],
    health: [],
  };
}

/** Reprend l'identifiant d'un sujet déjà affiché s'il partage au moins un article avec lui. */
export function keepStoryIds(stories: Story[], previous: Story[]): Story[] {
  const byUrl = new Map<string, string>();
  for (const story of previous) {
    for (const source of story.sources) byUrl.set(source.url, story.id);
    byUrl.set(story.url, story.id);
  }
  const taken = new Set<string>();
  return stories.map((story) => {
    const known = [story.url, ...story.sources.map((source) => source.url)]
      .map((url) => byUrl.get(url))
      .find((id): id is string => Boolean(id) && !taken.has(id as string));
    const id = known ?? story.id;
    taken.add(id);
    return id === story.id ? story : { ...story, id };
  });
}

function newest(left: CacheEntry | null, right: CacheEntry | null): CacheEntry | null {
  if (!left) return right;
  if (!right) return left;
  return right.at > left.at ? right : left;
}

/** Lit le fil avec des dépendances données. Sans cache mémoire partagé. */
export async function loadWireWith(deps: WireDeps, force = false, remembered: CacheEntry | null = null): Promise<WirePayload> {
  const now = deps.now();
  const key = feedsKey(deps.feeds);
  const disk = await readEntry(deps);
  if (!force && disk && disk.key === key && now - disk.at < TTL_MS) return disk.payload;
  // Hors ligne, la dernière copie reste affichée même si la liste de flux a changé depuis : mieux vaut elle que rien.
  const fallback = newest(disk, remembered);
  try {
    const collected = await collect(deps, now, fallback?.payload.health ?? []);
    if (collected.stories.length === 0) {
      // Hors ligne, chaque flux répond en erreur : la dernière copie reste, quel que soit son âge, et le disque n'est pas écrasé.
      return fallback ? { ...fallback.payload, stale: true, notice: NOTICE_EMPTY_STALE } : { ...collected, stale: true };
    }
    const payload = { ...collected, stories: keepStoryIds(collected.stories, fallback?.payload.stories ?? []) };
    await writeEntry(deps, { at: now, key, payload });
    return payload;
  } catch {
    return fallback ? { ...fallback.payload, stale: true, notice: NOTICE_STALE } : empty(now, NOTICE_NONE);
  }
}

/** Lit les flux donnés : par défaut la liste fournie, sinon celle des réglages (sources coupées, flux ajoutés). */
export async function loadWire(feeds: FeedConfig[] = FEEDS, force = false): Promise<WirePayload> {
  const deps = { ...defaultDeps(), feeds };
  const now = deps.now();
  const key = feedsKey(feeds);
  if (!force && memory && memory.key === key && now - memory.at < TTL_MS) return memory.payload;
  const payload = await loadWireWith(deps, force, memory);
  if (!payload.stale) memory = { at: now, key, payload };
  return payload;
}
