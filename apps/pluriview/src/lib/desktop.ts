/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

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

export async function translateTexts(items: TranslateIn[]): Promise<TranslateOut[]> {
  if (!inDesktop() || items.length === 0) return items.map((item) => ({ text: item.text, translated: null }));
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<TranslateOut[]>("translate_texts", { items });
}

export async function fetchMarkets(): Promise<FeedResponse[]> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<FeedResponse[]>("fetch_markets");
}

export async function checkUpdate(): Promise<{ status: number | null; body: string | null }> {
  if (!inDesktop()) return { status: null, body: null };
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<{ status: number | null; body: string | null }>("check_update");
}
