/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

// Le regroupement des articles en sujets vient de @viewkit/core. Ce module ne fait que
// lui passer les réglages de l'app (voir ViewKit/docs/MIGRATION.md, « lib/cluster.ts »).

import { clusterItems as clusterWithOptions, type ClusterOptions } from "@viewkit/core";
import { CLUSTER_TEXT } from "./text";
import type { DeskId, Story, WireItem } from "./types";

/**
 * Fusion entre français et néerlandais par les ancres (noms propres, nombres),
 * et rubrique « world » placée après les bureaux nationaux.
 */
const OPTIONS: ClusterOptions<DeskId> = { ...CLUSTER_TEXT, crossLanguage: true, trailingDesks: ["world"] };

export function clusterItems(items: WireItem[]): Story[] {
  return clusterWithOptions(items, OPTIONS);
}
