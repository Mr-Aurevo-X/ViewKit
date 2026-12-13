// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

// Plateforme de la WebView et canal de mise à jour, communs aux trois View.
// Pendant TypeScript du module Rust `viewkit-platform` : le Rust reste l'autorité
// (il refuse lui-même la vérification réseau hors Windows) ; ce module sert à
// choisir quoi afficher sans appel au backend.

export type Platform = "windows" | "linux" | "android" | "macos" | "other";

/** « github » : installateur Windows sur `<App>-Releases`. « flatpak » : Flatpak
 * (`flatpak update`), numéro de version lisible sur `<App>-Linux-Releases` si
 * l'utilisateur l'active. « manual » : APK installé à la main (Android) ou autre. */
export type UpdateChannel = "github" | "flatpak" | "manual";

const currentUserAgent = (): string => (typeof navigator === "undefined" ? "" : navigator.userAgent);

/**
 * Déduit la plateforme du user-agent de la WebView : WebView2 (Windows),
 * WebKitGTK (Linux, « X11; Linux » même sous Wayland), WebView Android
 * (« Linux; Android » : Android passe donc avant Linux).
 */
export function detectPlatform(userAgent: string = currentUserAgent()): Platform {
  if (/\bAndroid\b/i.test(userAgent)) return "android";
  if (/\bWindows\b/i.test(userAgent)) return "windows";
  if (/\b(Macintosh|Mac OS X)\b/i.test(userAgent)) return "macos";
  if (/\b(Linux|X11)\b/i.test(userAgent)) return "linux";
  return "other";
}

/**
 * Plateforme à poser en `data-platform` sur `<html>` quand la fenêtre a des bords droits.
 * Sous Linux la fenêtre Tauri est opaque (tauri.linux.conf.json : WebKitGTK sans rendu
 * DMABUF ne peint pas une fenêtre transparente), donc le cadre ne doit pas être arrondi.
 * Windows et Android gardent leur fenêtre transparente aux coins arrondis ; la version web
 * (`desktop` faux) n'est jamais marquée.
 */
export function squareWindowPlatform(desktop: boolean, userAgent: string = currentUserAgent()): "linux" | undefined {
  return desktop && detectPlatform(userAgent) === "linux" ? "linux" : undefined;
}

export function updateChannelFor(platform: Platform): UpdateChannel {
  if (platform === "windows") return "github";
  if (platform === "linux") return "flatpak";
  return "manual";
}

/** Vrai là où l'app peut lire le numéro de la dernière release : Windows, et Linux
 * (dépôt `*-Linux-Releases`, opt-in). Jamais sur Android (APK à la main). */
export function canCheckReleases(platform: Platform = detectPlatform()): boolean {
  return updateChannelFor(platform) !== "manual";
}

/** Vérification automatique par défaut : oui sous Windows (comme avant le portage),
 * non sous Linux (opt-in : le Flatpak se met à jour par `flatpak update`). */
export function checksUpdatesByDefault(platform: Platform = detectPlatform()): boolean {
  return updateChannelFor(platform) !== "flatpak";
}

/** Dépôt GitHub des publications de l'app pour la plateforme (« Owner/Repo »). */
export function releasesRepo(owner: string, app: string, platform: Platform = detectPlatform()): string {
  return updateChannelFor(platform) === "flatpak" ? `${owner}/${app}-Linux-Releases` : `${owner}/${app}-Releases`;
}
