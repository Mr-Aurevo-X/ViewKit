/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { FeedConfig, WireItem } from "./types";
import { parseDate } from "./format";
import { canonicalUrl, cleanText, clip, fnv1a, isGuide, safeHttpUrl } from "./text";

/** Longueur maximale de l'extrait affiché, points de suspension compris. */
export const EXCERPT_MAX = 280;

function blocks(xml: string, tag: string): string[] {
  const expression = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "gi");
  const found: string[] = [];
  for (const match of xml.matchAll(expression)) {
    if (match[1]) found.push(match[1]);
  }
  return found;
}

function firstTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match?.[1] ?? "";
}

function attributes(tag: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    values[(match[1] ?? "").toLowerCase()] = match[2] ?? match[3] ?? "";
  }
  return values;
}

function atomLink(entry: string): string | null {
  const head = entry.split(/<(content|summary)\b/i)[0] ?? entry;
  const candidates: { href: string; rel: string; type: string }[] = [];
  for (const match of head.matchAll(/<link\b([^>]*?)\/?>/gi)) {
    const attrs = attributes(match[0] ?? "");
    if (attrs.href) candidates.push({ href: attrs.href, rel: attrs.rel ?? "", type: attrs.type ?? "" });
  }
  const preferred =
    candidates.find((link) => link.rel === "alternate" && (!link.type || link.type.includes("html"))) ??
    candidates.find((link) => !link.rel || link.rel === "alternate") ??
    candidates[0];
  return preferred ? safeHttpUrl(preferred.href) : null;
}

function rssLink(item: string): string | null {
  // Le lien peut venir avant ou après la description : on retire d'abord les blocs de texte,
  // qui peuvent contenir leurs propres liens.
  const outside = item.replace(/<(description|content:encoded|summary)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const text = cleanText(firstTag(outside, "link") || firstTag(outside, "guid"));
  return safeHttpUrl(text);
}

function published(block: string): string | null {
  const raw =
    firstTag(block, "pubDate") ||
    firstTag(block, "published") ||
    firstTag(block, "updated") ||
    firstTag(block, "a10:updated") ||
    firstTag(block, "dc:date") ||
    firstTag(block, "date");
  return parseDate(cleanText(raw));
}

function summaryOf(block: string): string {
  const raw = firstTag(block, "description") || firstTag(block, "summary") || firstTag(block, "content");
  return clip(cleanText(raw), EXCERPT_MAX - 1);
}

export function parseFeed(xml: string, feed: FeedConfig, now = Date.now()): WireItem[] {
  const document = xml.replace(/^\uFEFF/, "");
  const atom = /<feed[\s>]/i.test(document) && /<entry[\s>]/i.test(document);
  const chunks = atom ? blocks(document, "entry") : blocks(document, "item");
  const items: WireItem[] = [];
  const maxAge = 14 * 24 * 60 * 60 * 1000;

  for (const chunk of chunks) {
    const title = cleanText(firstTag(chunk, "title"));
    const category = cleanText(firstTag(chunk, "category"));
    const url = atom ? atomLink(chunk) : rssLink(chunk);
    const publishedAt = published(chunk);
    if (!title || !url || !publishedAt) continue;
    if (isGuide(title, category)) continue;
    const age = now - Date.parse(publishedAt);
    if (age > maxAge || age < -6 * 60 * 60 * 1000) continue;
    items.push({
      id: fnv1a(canonicalUrl(url)),
      title,
      summary: summaryOf(chunk),
      url,
      outletId: feed.id,
      outlet: feed.outlet,
      desk: feed.desk,
      category: feed.category,
      language: feed.language,
      kind: feed.kind,
      weight: feed.weight,
      publishedAt,
    });
    if (items.length >= feed.limit) break;
  }
  return items;
}

/** Date de l'article le plus récent du flux, sans limite d'âge : sert à repérer un flux qui ne publie plus. */
export function newestPublished(xml: string): string | null {
  const document = xml.replace(/^﻿/, "");
  const atom = /<feed[\s>]/i.test(document) && /<entry[\s>]/i.test(document);
  let newest: string | null = null;
  for (const chunk of blocks(document, atom ? "entry" : "item")) {
    const date = published(chunk);
    if (date && (!newest || date > newest)) newest = date;
  }
  return newest;
}

export function looksLikeFeed(xml: string): boolean {
  return /<(rss|feed|item|entry)\b/i.test(xml);
}
