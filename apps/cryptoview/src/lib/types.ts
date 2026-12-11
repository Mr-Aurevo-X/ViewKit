// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

// Les structures viennent de @viewkit/core ; cette app ne déclare que son vocabulaire
// et ses ajouts (voir ViewKit/docs/MIGRATION.md, « lib/types.ts »).

import type * as core from "@viewkit/core";

export type DeskId = "marches" | "bitcoin" | "altcoins" | "regulation" | "analyses";

export type OutletKind = "presse" | "officielle" | "laboratoire" | "specialiste" | "analyse";

export type FeedLanguage = "fr" | "en" | "de";

/** Point de vue d'une source d'analyse : d'où parle son auteur. */
export type Stance = "fonds" | "exchange" | "independant" | "donnees" | "institution" | "sceptique";

export type UiLang = "fr" | "en";

export type ViewId = "journal" | "cours" | "fiches" | "pros" | "semaine" | "acteurs" | "suivis" | "glossaire" | "charte" | "reglages";

/** Vocabulaire de l'app, qui paramètre les types du cœur. */
export type Vocab = { desk: DeskId; language: FeedLanguage; kind: OutletKind; ui: UiLang; view: ViewId };

export type { ThemeId } from "@viewkit/core";

/** Flux ajouté par l'utilisateur, gardé dans les réglages locaux. */
export type CustomFeed = core.CustomFeed<Vocab>;

export type WireItem = core.WireItem<Vocab>;

export type StorySource = core.StorySource<Vocab>;

/** Sujet regroupé. `actors` est vide quand l'app ne suit pas d'acteurs. */
export type Story = core.Story<Vocab>;

export type FeedConfig = core.FeedConfig<Vocab> & {
  /** Garde seulement les titres ou extraits qui correspondent (flux généralistes). */
  filter?: RegExp;
  /** Âge maximal en jours (14 par défaut). */
  maxDays?: number;
  /** Point de vue, pour les sources de l'onglet Pros. */
  stance?: Stance;
  /** Vrai pour une source ajoutée par le lecteur. */
  custom?: boolean;
};

/**
 * État d'un flux. Le cœur y ajoute `lastOk`, `newest` et `custom`, que CryptoView
 * remplira à l'étape `wire` ; d'ici là, ils restent hors du type de l'app.
 */
export type SourceHealth = Omit<core.SourceHealth<Vocab>, "lastOk" | "newest" | "custom">;

export type WirePayload = Omit<core.WirePayload<Vocab>, "health"> & {
  analyses: WireItem[];
  health: SourceHealth[];
};

export type ReaderSettings = core.ReaderSettings<Vocab> & {
  actor: string | null;
  coin: string;
  watch: string[];
};
