/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { detectPlatform } from "@viewkit/core";

export type FeedResponse = {
  url: string;
  status: number | null;
  body: string | null;
  error: string | null;
  ms: number;
};

export function inDesktop(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Vrai dans l'app Android : pas de fenêtre à piloter, l'écran entier est à l'app. */
export function onMobile(): boolean {
  return inDesktop() && detectPlatform() === "android";
}

/** Vrai dans l'app Linux (WebKitGTK) : la mise à jour s'installe par Flatpak. */
export function onLinux(): boolean {
  return inDesktop() && detectPlatform() === "linux";
}

export async function fetchFeeds(urls: string[]): Promise<FeedResponse[]> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<FeedResponse[]>("fetch_feeds", { urls });
}

export async function readCache(): Promise<string | null> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<string | null>("read_cache");
}

export async function writeCache(json: string): Promise<void> {
  const { invoke } = await import("@tauri-apps/api/core");
  await invoke("write_cache", { json });
}

export type TranslateIn = { text: string; from: string; to: string };
export type TranslateOut = { text: string; translated: string | null };

export type PriceFile = { fetchedAt: string; stale: boolean; csv: string };

export async function readPriceHistory(force: boolean): Promise<string[]> {
  if (!inDesktop()) return [];
  const { invoke } = await import("@tauri-apps/api/core");
  const file = await invoke<{ files: unknown }>("read_price_history", { force });
  return Array.isArray(file?.files) ? file.files.filter((item): item is string => typeof item === "string") : [];
}

export async function readModelPrices(force: boolean): Promise<unknown> {
  if (!inDesktop()) return null;
  const { invoke } = await import("@tauri-apps/api/core");
  const file = await invoke<{ rows: unknown }>("read_model_prices", { force });
  return file?.rows ?? null;
}

export async function readPrices(force: boolean): Promise<PriceFile | null> {
  if (!inDesktop()) return null;
  const { invoke } = await import("@tauri-apps/api/core");
  const file = await invoke<{ fetchedAt: number; stale: boolean; csv: string }>("read_prices", { force });
  if (!file?.csv) return null;
  const fetchedAt = new Date(file.fetchedAt * 1000).toISOString();
  return { fetchedAt, stale: Boolean(file.stale), csv: file.csv };
}

export async function translateTexts(items: TranslateIn[]): Promise<TranslateOut[]> {
  if (!inDesktop() || items.length === 0) return items.map((item) => ({ text: item.text, translated: null }));
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<TranslateOut[]>("translate_texts", { items });
}

export async function checkUpdate(): Promise<{ status: number | null; body: string | null }> {
  if (!inDesktop()) return { status: null, body: null };
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<{ status: number | null; body: string | null }>("check_update");
}
