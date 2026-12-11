/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { WirePayload } from "./types";

/** Nombre de sujets de la nouvelle lecture absents de celle qui est affichée. */
export function newStoryCount(current: WirePayload, next: WirePayload): number {
  const known = new Set(current.stories.map((story) => story.id));
  return next.stories.filter((story) => !known.has(story.id)).length;
}
