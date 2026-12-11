/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { SourceHealth } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Une source qui échoue depuis moins longtemps peut juste avoir eu un raté. */
const FAILING_DAYS = 2;
/** Un flux qui répond mais ne publie plus rien depuis ce délai est sans doute abandonné. */
const QUIET_DAYS = 14;

export type SourceStatus =
  | { level: "ok" }
  | { level: "blip" }
  | { level: "watch"; reason: "failing"; days: number | null }
  | { level: "watch"; reason: "quiet"; days: number | null };

function daysSince(iso: string | null | undefined, now: number): number | null {
  if (!iso) return null;
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return null;
  return Math.max(0, Math.floor((now - at) / DAY_MS));
}

/**
 * Classe une source :
 * - « failing » : elle ne répond plus depuis au moins deux jours, ou n'a jamais répondu ;
 * - « quiet » : elle répond, mais son dernier article a plus de quatorze jours ;
 * - « blip » : un échec récent, sans doute passager.
 */
export function sourceStatus(source: SourceHealth, now: number): SourceStatus {
  if (!source.ok) {
    const days = daysSince(source.lastOk, now);
    if (days === null || days >= FAILING_DAYS) return { level: "watch", reason: "failing", days };
    return { level: "blip" };
  }
  const quiet = daysSince(source.newest, now);
  if (quiet === null || quiet >= QUIET_DAYS) return { level: "watch", reason: "quiet", days: quiet };
  return { level: "ok" };
}

/** Sources à surveiller d'abord, puis par nom. */
export function sortForReview(health: SourceHealth[], now: number): SourceHealth[] {
  const rank = (source: SourceHealth) => {
    const status = sourceStatus(source, now);
    return status.level === "watch" ? 0 : status.level === "blip" ? 1 : 2;
  };
  return [...health].sort((left, right) => rank(left) - rank(right) || left.outlet.localeCompare(right.outlet, "fr"));
}
