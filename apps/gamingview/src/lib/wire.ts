/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { clusterItems } from "./cluster";
import { fetchFeeds, inDesktop, readCache, writeCache } from "./desktop";
import { feedsKey } from "./feeds";
import { looksLikeFeed, newestPublished, parseFeed } from "./rss";
import type { FeedConfig, SourceHealth, WireItem, WirePayload } from "./types";

const TTL_MS = 10 * 60 * 1000;
const STALE_MS = 6 * 60 * 60 * 1000;
const WINDOW_DAYS = 14;

type CacheEntry = { at: number; key?: string; payload: WirePayload };

let memory: CacheEntry | null = null;

function isEntry(value: unknown): value is CacheEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as CacheEntry;
  return typeof entry.at === "number" && Array.isArray(entry.payload?.stories) && Array.isArray(entry.payload?.health);
}

async function readDisk(): Promise<CacheEntry | null> {
  if (!inDesktop()) return null;
  try {
    const raw = await readCache();
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isEntry(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function writeDisk(entry: CacheEntry): Promise<void> {
  if (!inDesktop()) return;
  try {
    await writeCache(JSON.stringify(entry));
  } catch {
    // Le cache disque est un confort. Le journal reste lisible sans lui.
  }
}

export type Pulled = { feed: FeedConfig; ok: boolean; status: number | null; error: string | null; ms: number; items: WireItem[]; newest: string | null };

async function pullAll(feeds: FeedConfig[], now: number): Promise<Pulled[]> {
  const failed = (feed: FeedConfig, error: string, status: number | null = null, ms = 0): Pulled => ({
    feed,
    ok: false,
    status,
    error,
    ms,
    items: [],
    newest: null,
  });
  if (!inDesktop()) return feeds.map((feed) => failed(feed, "Hors de l'application"));
  if (feeds.length === 0) return [];
  const bodies = await fetchFeeds(feeds.map((feed) => feed.url));
  const byUrl = new Map(bodies.map((body) => [body.url, body]));
  return feeds.map((feed) => {
    const got = byUrl.get(feed.url);
    if (!got) return failed(feed, "Flux injoignable");
    if (got.error || got.body == null) return failed(feed, got.error ?? "Flux injoignable", got.status, got.ms);
    if (!looksLikeFeed(got.body)) return failed(feed, "Réponse inattendue", got.status, got.ms);
    return {
      feed,
      ok: true,
      status: got.status,
      error: null,
      ms: got.ms,
      items: parseFeed(got.body, feed, now),
      newest: newestPublished(got.body),
    };
  });
}

/**
 * État d'une source après une lecture. La date de dernière lecture réussie et celle du dernier article
 * viennent de la lecture précédente quand la source ne répond pas : on sait ainsi depuis quand elle est muette.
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

async function collect(feeds: FeedConfig[], previous: SourceHealth[], now: number): Promise<WirePayload> {
  const results = await pullAll(feeds, now);
  const before = new Map(previous.map((source) => [source.id, source]));
  const items = results.flatMap((result) => result.items);
  const health = results
    .map((result) => healthOf(result, before.get(result.feed.id), now))
    .sort((left, right) => left.desk.localeCompare(right.desk) || left.outlet.localeCompare(right.outlet, "fr"));
  const stories = clusterItems(items).slice(0, 280);
  const silent = health.filter((source) => !source.ok).length;
  const outside = !inDesktop();
  return {
    generatedAt: new Date(now).toISOString(),
    fetchedAt: new Date(now).toISOString(),
    stale: outside,
    notice: outside
      ? "GamingView se lit dans sa fenêtre, sur cet ordinateur."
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

/** Lit les flux donnés. Le cache n'est réutilisé que s'il a été fait avec la même liste de flux. */
export async function loadWire(feeds: FeedConfig[], force = false): Promise<WirePayload> {
  const now = Date.now();
  const key = feedsKey(feeds);
  if (!force && memory && memory.key === key && now - memory.at < TTL_MS) return memory.payload;
  const disk = memory ? null : await readDisk();
  if (!force && disk && disk.key === key && now - disk.at < TTL_MS) {
    memory = disk;
    return disk.payload;
  }
  const last = memory ?? disk;
  const sameList = last?.key === key;
  try {
    const payload = await collect(feeds, last?.payload.health ?? [], now);
    if (payload.stories.length === 0 && sameList && last && now - last.at < STALE_MS) {
      return { ...last.payload, stale: true, notice: "Flux indisponibles. Dernière lecture conservée." };
    }
    const entry = { at: now, key, payload };
    memory = entry;
    await writeDisk(entry);
    return payload;
  } catch {
    if (sameList && last && now - last.at < STALE_MS) {
      return { ...last.payload, stale: true, notice: "Lecture impossible. Dernière copie conservée." };
    }
    return empty(now, "Aucune source n'a répondu.");
  }
}
