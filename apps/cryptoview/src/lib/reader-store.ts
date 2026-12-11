// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

"use client";

import { useSyncExternalStore } from "react";
import { activeFeeds } from "./feeds";
import { DEFAULT_SETTINGS, STORAGE_KEY, loadSettings } from "./settings";
import type { FeedConfig, ReaderSettings } from "./types";

let settings = DEFAULT_SETTINGS;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function ensure(): ReaderSettings {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    settings = loadSettings(localStorage.getItem(STORAGE_KEY));
  }
  return settings;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onPop = () => listener();
  window.addEventListener("popstate", onPop);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", onPop);
  };
}

export function useReaderSettings(): ReaderSettings {
  return useSyncExternalStore(subscribe, ensure, () => DEFAULT_SETTINGS);
}

/** Sources que le lecteur garde ouvertes, plus celles qu'il a ajoutées. */
export function readerFeeds(): FeedConfig[] {
  const current = ensure();
  return activeFeeds(current.disabledFeeds, current.customFeeds);
}

export function updateSettings(patch: Partial<ReaderSettings>) {
  settings = { ...ensure(), ...patch };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  document.documentElement.dataset.theme = settings.theme;
  document.documentElement.lang = settings.ui;
  emit();
}

export function useStoryId(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get("story"),
    () => null,
  );
}

export function setStoryId(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("story", id);
  else url.searchParams.delete("story");
  window.history.pushState(null, "", url);
  emit();
}
