/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

/** Adresse à ouvrir dans le navigateur du système, ou null si le lien reste dans l'app. Seul https sort. */
export function externalUrl(href: string, appOrigin: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.origin === appOrigin) return null;
  return url.toString();
}
