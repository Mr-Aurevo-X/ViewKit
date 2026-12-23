// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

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

/** Vrai dans l'app Android : pas de barre de fenêtre, Android gère la fenêtre. */
export function onAndroid(): boolean {
  return detectPlatform() === "android";
}

/** Vrai dans l'app Linux (WebKitGTK) : la mise à jour s'installe par Flatpak. */
export function onLinux(): boolean {
  return detectPlatform() === "linux";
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

export type MarketFile = { fetchedAt: string; stale: boolean; json: unknown; error: string | null };

async function market(command: string, args: Record<string, unknown>): Promise<MarketFile> {
  if (!inDesktop()) throw new Error("Hors de l'application");
  const { invoke } = await import("@tauri-apps/api/core");
  const file = await invoke<{ fetchedAt: number; stale: boolean; json: string; error: string | null }>(command, args);
  return {
    fetchedAt: new Date(file.fetchedAt * 1000).toISOString(),
    stale: Boolean(file.stale),
    json: JSON.parse(file.json) as unknown,
    error: file.error ?? null,
  };
}

export const readMarket = (force: boolean) => market("read_market", { force });
export const readGlobal = (force: boolean) => market("read_global", { force });
export const readCoin = (id: string, force: boolean) => market("read_coin", { id, force });
export const readChart = (id: string, days: 1 | 7 | 30 | 365) => market("read_chart", { id, days });
export const readFearGreed = (force: boolean) => market("read_fear_greed", { force });

export async function translateTexts(items: TranslateIn[]): Promise<TranslateOut[]> {
  if (!inDesktop() || items.length === 0) return items.map((item) => ({ text: item.text, translated: null }));
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<TranslateOut[]>("translate_texts", { items });
}

export type UpdateInfo = {
  /** « github » (Windows), « flatpak » (Linux, vérification opt-in), « manual » (Android). */
  channel: "github" | "flatpak" | "manual";
  enabled: boolean;
  current: string;
  latest: string | null;
  newer: boolean;
  url: string | null;
  error: string | null;
};

/** Lecture seule de la dernière release publique (CryptoView-Releases sous Windows,
 * CryptoView-Linux sous Linux). Rien n'est téléchargé. */
export async function checkUpdate(force: boolean): Promise<UpdateInfo | null> {
  if (!inDesktop()) return null;
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<UpdateInfo>("check_update", { force });
}

export async function setUpdateCheck(enabled: boolean): Promise<boolean> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<boolean>("set_update_check", { enabled });
}

/** Message d'échec lisible. Sous Linux, un dépôt de releases absent ou encore privé répond 404 ;
 * sous Windows, 403 veut dire que GitHub limite les demandes : le message Flatpak n'y a pas de sens. */
export function updateFailure(error: string, linux = onLinux()): { key: "updNoRelease" } | { key: "updFailed"; error: string } {
  return linux && /^HTTP 40[34]$/.test(error.trim()) ? { key: "updNoRelease" } : { key: "updFailed", error };
}
