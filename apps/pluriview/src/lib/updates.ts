/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { checksUpdatesByDefault, releasesRepo } from "@viewkit/core";

// Installateurs Windows sur PluriView-Releases ; Flatpak sur PluriView-Linux-Releases
// (sous Linux, la vérification est opt-in et le bouton n'ouvre que la page de release).
const REPO = releasesRepo("Mr-Aurevo-X", "PluriView");
const RELEASES_REPO = `https://github.com/${REPO}`;
const DOWNLOAD_PATH = new RegExp(`^/${REPO}/releases/download/(v?\\d+\\.\\d+\\.\\d+)/[^/]+$`);
export const RELEASES_PAGE = `${RELEASES_REPO}/releases/latest`;

export type UpdateManifest = {
  version: string;
  notes: string;
  url: string | null;
};

export type UpdatePhase =
  | { phase: "idle" }
  | { phase: "checking" }
  | { phase: "current"; version: string }
  | { phase: "available"; version: string; notes: string; page: string }
  | { phase: "none" }
  | { phase: "error"; code: "network" | "invalid" };

export type UpdateEvery = "off" | "start" | "6" | "12" | "24";

export const UPDATE_EVERY: UpdateEvery[] = ["off", "start", "6", "12", "24"];

/** Fréquence par défaut : chaque jour sous Windows (comme avant), désactivée sous
 * Linux, où la vérification est opt-in (le Flatpak se met à jour par `flatpak update`). */
export function defaultUpdateEvery(): UpdateEvery {
  return checksUpdatesByDefault() ? "24" : "off";
}

export function parseUpdateManifest(body: string): UpdateManifest | null {
  try {
    const data = JSON.parse(body) as unknown;
    if (!data || typeof data !== "object") return null;
    const record = data as Record<string, unknown>;
    const version = typeof record.version === "string" ? record.version.trim().replace(/^v/, "") : "";
    if (!/^\d+\.\d+\.\d+$/.test(version)) return null;
    const notes = typeof record.notes === "string" ? record.notes.slice(0, 2000) : "";
    let url: string | null = null;
    if (record.platforms && typeof record.platforms === "object") {
      for (const value of Object.values(record.platforms as Record<string, unknown>)) {
        if (!value || typeof value !== "object") continue;
        const candidate = (value as { url?: unknown }).url;
        if (typeof candidate === "string" && candidate.startsWith("https://")) {
          url = candidate;
          break;
        }
      }
    }
    return { version, notes, url };
  } catch {
    return null;
  }
}

/** Page de la publication sur GitHub, jamais le fichier d'installation lui-même. */
export function releasePageUrl(downloadUrl: string | null): string {
  if (!downloadUrl) return RELEASES_PAGE;
  let url: URL;
  try {
    url = new URL(downloadUrl);
  } catch {
    return RELEASES_PAGE;
  }
  // Only PluriView's release repository is accepted, with a plain version tag.
  const match = url.pathname.match(DOWNLOAD_PATH);
  if (url.protocol === "https:" && url.hostname === "github.com" && match) {
    return `${RELEASES_REPO}/releases/tag/${match[1]}`;
  }
  return RELEASES_PAGE;
}

export function compareVersions(left: string, right: string): number {
  const a = left.split(".").map((part) => Number(part) || 0);
  const b = right.split(".").map((part) => Number(part) || 0);
  for (let index = 0; index < 3; index += 1) {
    const gap = (a[index] ?? 0) - (b[index] ?? 0);
    if (gap !== 0) return gap;
  }
  return 0;
}

export function decideUpdate(installed: string, response: { status: number | null; body: string | null }): UpdatePhase {
  if (response.status === 404) return { phase: "none" };
  if (response.status !== 200) return { phase: "error", code: "network" };
  const manifest = response.body ? parseUpdateManifest(response.body) : null;
  if (!manifest) return { phase: "error", code: "invalid" };
  if (compareVersions(manifest.version, installed) > 0) {
    return { phase: "available", version: manifest.version, notes: manifest.notes, page: releasePageUrl(manifest.url) };
  }
  return { phase: "current", version: installed };
}

export function everyMs(every: UpdateEvery): number | null {
  if (every === "off" || every === "start") return null;
  return Number(every) * 60 * 60 * 1000;
}

/** Contenu du bandeau « nouvelle version », ou null s'il ne doit pas s'afficher (rien de neuf, ou « Plus tard » pour cette version). */
export function updateBanner(phase: UpdatePhase, dismissed: string | null): { version: string; page: string } | null {
  if (phase.phase !== "available" || phase.version === dismissed) return null;
  return { version: phase.version, page: phase.page };
}
