// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Types communs aux View.
 * Version commune à PluriView, CryptoView et GamingView (voir docs/MIGRATION.md).
 *
 * Chaque type existe sous deux formes :
 * - `Story<V>`, générique sur le vocabulaire complet d'une View (rubriques, langues, types de médias…) ;
 * - `StoryOf<Desk, Lang, Kind>`, à paramètres séparés, sur laquelle repose la première.
 * `Story<V>` n'est qu'un raccourci : les deux formes désignent exactement le même type,
 * quel que soit le nombre de champs du vocabulaire.
 * Le cœur contient ce que les trois View ont en commun ; chaque View ajoute le reste par intersection,
 * par exemple `FeedConfig<CryptoVocabulary> & { stance?: Stance }`.
 */

/** Vocabulaire d'une View : les valeurs permises pour chaque notion. */
export interface ViewVocabulary {
  /** Rubriques (`DeskId`). */
  desk: string;
  /** Langues des flux (`FeedLanguage`). */
  language: string;
  /** Types de médias (`OutletKind`). */
  kind: string;
  /** Langues de l'interface (`UiLang`). */
  ui: string;
  /** Onglets (`ViewId`). */
  view: string;
}

/** Partie du vocabulaire utile au contenu (flux, articles, sujets). */
export type ContentVocabulary = Pick<ViewVocabulary, "desk" | "language" | "kind">;

/** Rubrique « à la une » : pas de filtre par rubrique. */
export const FRONT_PAGE_DESK = "une";

/** Thèmes de l'interface. */
export type ThemeId = "void" | "clair" | "journal";

/** Fenêtres de lecture proposées, en jours. */
export type ReadingDays = 3 | 7 | 14;

// --- Formes à paramètres séparés ---

/** Flux intégré à une View. */
export type FeedConfigOf<Desk extends string = string, Lang extends string = string, Kind extends string = string> = {
  id: string;
  outlet: string;
  url: string;
  homepage: string;
  desk: Desk;
  category: string;
  language: Lang;
  kind: Kind;
  weight: number;
  limit: number;
};

/** Flux ajouté par le lecteur, gardé dans les réglages locaux. */
export type CustomFeedOf<Desk extends string = string, Lang extends string = string> = {
  id: string;
  outlet: string;
  url: string;
  desk: Desk;
  language: Lang;
};

/** Article lu dans un flux. */
export type WireItemOf<Desk extends string = string, Lang extends string = string, Kind extends string = string> = {
  id: string;
  title: string;
  summary: string;
  url: string;
  outletId: string;
  outlet: string;
  desk: Desk;
  category: string;
  language: Lang;
  kind: Kind;
  weight: number;
  publishedAt: string;
};

/** Source d'un sujet. */
export type StorySourceOf<Lang extends string = string, Kind extends string = string> = {
  outletId: string;
  outlet: string;
  url: string;
  title: string;
  language: Lang;
  kind: Kind;
  publishedAt: string;
};

/** Sujet : un ou plusieurs articles regroupés. */
export type StoryOf<Desk extends string = string, Lang extends string = string, Kind extends string = string> = {
  id: string;
  title: string;
  summary: string;
  summaryOutlet: string;
  url: string;
  desks: Desk[];
  category: string;
  language: Lang;
  importance: "important" | "standard";
  publishedAt: string;
  /** Acteurs cités ; vide pour une View sans acteurs. */
  actors: string[];
  sources: StorySourceOf<Lang, Kind>[];
  verification: "single_source" | "cross_checked";
};

/** État d'un flux après une lecture. */
export type SourceHealthOf<Desk extends string = string> = {
  id: string;
  outlet: string;
  desk: Desk;
  ok: boolean;
  status: number | null;
  error: string | null;
  items: number;
  ms: number;
  /** Dernière lecture réussie du flux, conservée d'une lecture à l'autre. */
  lastOk: string | null;
  /** Article le plus récent trouvé dans le flux, même hors de la fenêtre affichée. */
  newest: string | null;
  /** Vrai pour un flux ajouté par le lecteur. */
  custom: boolean;
};

/** Résultat d'une lecture de tous les flux. */
export type WirePayloadOf<Desk extends string = string, Lang extends string = string, Kind extends string = string> = {
  generatedAt: string;
  fetchedAt: string;
  stale: boolean;
  notice: string | null;
  windowDays: number;
  stories: StoryOf<Desk, Lang, Kind>[];
  health: SourceHealthOf<Desk>[];
};

/** Sujet suivi par le lecteur, avec le nombre de sources vu la dernière fois. */
export type Follow = { id: string; title: string; sources: number };

/** Réglages du lecteur, gardés sur l'ordinateur. */
export type ReaderSettingsOf<Desk extends string = string, Lang extends string = string, Ui extends string = string, View extends string = string> = {
  ui: Ui;
  theme: ThemeId;
  view: View;
  desk: typeof FRONT_PAGE_DESK | Desk;
  category: string | null;
  /** Acteur choisi (View avec acteurs). Absent ou null : pas de filtre. */
  actor?: string | null;
  query: string;
  days: ReadingDays;
  essential: boolean;
  languages: Lang[];
  follows: Follow[];
  read: string[];
  /** Identifiants des flux intégrés que le lecteur a coupés. */
  disabledFeeds: string[];
  customFeeds: CustomFeedOf<Desk, Lang>[];
};

// --- Raccourcis sur le vocabulaire d'une View ---

export type FeedConfig<V extends ContentVocabulary = ContentVocabulary> = FeedConfigOf<V["desk"], V["language"], V["kind"]>;
export type CustomFeed<V extends ContentVocabulary = ContentVocabulary> = CustomFeedOf<V["desk"], V["language"]>;
export type WireItem<V extends ContentVocabulary = ContentVocabulary> = WireItemOf<V["desk"], V["language"], V["kind"]>;
export type StorySource<V extends ContentVocabulary = ContentVocabulary> = StorySourceOf<V["language"], V["kind"]>;
export type Story<V extends ContentVocabulary = ContentVocabulary> = StoryOf<V["desk"], V["language"], V["kind"]>;
export type SourceHealth<V extends ContentVocabulary = ContentVocabulary> = SourceHealthOf<V["desk"]>;
export type WirePayload<V extends ContentVocabulary = ContentVocabulary> = WirePayloadOf<V["desk"], V["language"], V["kind"]>;
export type ReaderSettings<V extends ViewVocabulary = ViewVocabulary> = ReaderSettingsOf<V["desk"], V["language"], V["ui"], V["view"]>;
