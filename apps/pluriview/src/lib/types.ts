/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

// Les structures viennent de @viewkit/core ; cette app ne déclare que son vocabulaire
// et ses ajouts (voir ViewKit/docs/MIGRATION.md, « lib/types.ts »).

import type * as core from "@viewkit/core";
import type { UpdateEvery } from "./updates";

export type DeskId = "be" | "fr" | "lu" | "eu" | "world";

export type OutletKind = "presse" | "officielle" | "specialiste";

export type FeedLanguage = "fr" | "nl" | "de" | "en" | "lb";

export type UiLang = "fr" | "en" | "nl";

export type ViewId = "journal" | "bourse" | "suivis" | "glossaire" | "charte" | "reglages";

/** Vocabulaire de l'app, qui paramètre les types du cœur. */
export type Vocab = { desk: DeskId; language: FeedLanguage; kind: OutletKind; ui: UiLang; view: ViewId };

export type { ThemeId } from "@viewkit/core";

/** Flux ajouté par l'utilisateur, gardé dans les réglages locaux. */
export type CustomFeed = core.CustomFeed<Vocab>;

export type WireItem = core.WireItem<Vocab>;

export type StorySource = core.StorySource<Vocab>;

/** Sujet regroupé. `actors` est vide quand l'app ne suit pas d'acteurs. */
export type Story = core.Story<Vocab>;

export type FeedConfig = core.FeedConfig<Vocab>;

export type SourceHealth = core.SourceHealth<Vocab>;

export type WirePayload = core.WirePayload<Vocab>;

export type ReaderSettings = core.ReaderSettings<Vocab> & { updateEvery: UpdateEvery };
