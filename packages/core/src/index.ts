// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

export { defineView, validateViewConfig } from "./config.ts";
export type { ViewConfig } from "./config.ts";
export { voidGlow } from "./theme.ts";
export { BUILD_ORIGIN, SOURCE_URL } from "./origin.ts";
export {
  DEFAULT_TIME_ZONE,
  FUTURE_TOLERANCE_MS,
  NO_DATE,
  dayKey,
  formatDate,
  formatDay,
  formatEditionHeadline,
  formatMoment,
  languageLabel,
  parseDate,
  withinDays,
} from "./format.ts";
export { FRONT_PAGE_DESK, selectStories, storyMatches } from "./filter.ts";
export type { FilterableStory, FilterOptions, FilterSettings } from "./filter.ts";
export {
  BASE_STOP_WORDS,
  brandOf,
  canonicalUrl,
  cleanText,
  clip,
  decodeEntities,
  domainOf,
  fnv1a,
  isCommonAnchor,
  isGuide,
  jaccard,
  normalizeTitle,
  productTokens,
  removeBlocks,
  safeHttpUrl,
  sharedCount,
  stripTags,
  titleAnchors,
  titleTokens,
} from "./text.ts";
export type { AnchorOptions } from "./text.ts";
export { CLUSTER_WINDOW_MS, DEFAULT_OFFICIAL_KINDS, MAX_ITEMS_PER_STORY, clusterItems, independentSources } from "./cluster.ts";
export type { ClusterItem, ClusterOptions, ClusterSource, ClusterStory } from "./cluster.ts";
export type {
  ContentVocabulary,
  CustomFeed,
  CustomFeedOf,
  FeedConfig,
  FeedConfigOf,
  Follow,
  ReaderSettings,
  ReaderSettingsOf,
  ReadingDays,
  SourceHealth,
  SourceHealthOf,
  Story,
  StoryOf,
  StorySource,
  StorySourceOf,
  ThemeId,
  ViewVocabulary,
  WireItem,
  WireItemOf,
  WirePayload,
  WirePayloadOf,
} from "./types.ts";
export { canCheckReleases, checksUpdatesByDefault, detectPlatform, releasesRepo, squareWindowPlatform, updateChannelFor } from "./platform.ts";
export type { Platform, UpdateChannel } from "./platform.ts";
