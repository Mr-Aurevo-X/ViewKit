/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { canCheckReleases, detectPlatform } from "@viewkit/core";

const currentUserAgent = (): string => (typeof navigator === "undefined" ? "" : navigator.userAgent);

/** Vrai dans la WebView Android : pas de fenêtre à réduire, agrandir ou fermer. */
export function isAndroid(userAgent: string = currentUserAgent()): boolean {
  return detectPlatform(userAgent) === "android";
}

/** Vrai sous Linux (WebKitGTK) : les mises à jour passent par Flatpak. */
export function isLinux(userAgent: string = currentUserAgent()): boolean {
  return detectPlatform(userAgent) === "linux";
}

/** Vrai là où l'app lit le numéro de la dernière release publique (Windows). */
export function checksReleases(userAgent: string = currentUserAgent()): boolean {
  return canCheckReleases(detectPlatform(userAgent));
}
