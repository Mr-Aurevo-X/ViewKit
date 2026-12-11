/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

// Le regroupement des articles en sujets vient de @viewkit/core. Ce module ne fait que
// lui passer les réglages de l'app (voir ViewKit/docs/MIGRATION.md, « lib/cluster.ts »).

import { clusterItems as clusterWithOptions, type ClusterOptions } from "@viewkit/core";
import { matchActors } from "./actors";
import { classify } from "./desks";
import type { DeskId, Story, WireItem } from "./types";

/** Acteurs cités, et rubriques et catégorie recalculées sur le titre et l'extrait. */
const OPTIONS: ClusterOptions<DeskId> = {
  matchActors,
  classify: (item) => classify(item.desk, item.category, `${item.title} ${item.summary}`),
};

export function clusterItems(items: WireItem[]): Story[] {
  return clusterWithOptions(items, OPTIONS);
}
