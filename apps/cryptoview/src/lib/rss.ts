// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import type { FeedConfig, WireItem } from "./types";
import { canonicalUrl, cleanText, clip, fnv1a, isGuide, removeBlocks, safeHttpUrl } from "./text";

const WORD = /[a-z0-9_]/i;
const MAX_LINK_TAG = 2000;

/**
 * Trouve le prochain élément `<tag …>contenu</tag>` à partir de `from`, sans regex :
 * chaque recherche avance, donc un corps piégé (balises jamais fermées) reste linéaire.
 */
function nextElement(xml: string, lower: string, tag: string, from: number): { inner: string; next: number } | null {
  const open = `<${tag.toLowerCase()}`;
  const close = `</${tag.toLowerCase()}>`;
  let at = from;
  for (;;) {
    const start = lower.indexOf(open, at);
    if (start < 0) return null;
    if (WORD.test(lower.charAt(start + open.length))) {
      at = start + 1;
      continue;
    }
    const gt = lower.indexOf(">", start + open.length);
    if (gt < 0) return null;
    const end = lower.indexOf(close, gt + 1);
    if (end < 0) return null;
    return { inner: xml.slice(gt + 1, end), next: end + close.length };
  }
}

function blocks(xml: string, tag: string): string[] {
  const lower = xml.toLowerCase();
  const found: string[] = [];
  let from = 0;
  for (;;) {
    const element = nextElement(xml, lower, tag, from);
    if (!element) break;
    if (element.inner) found.push(element.inner);
    from = element.next;
  }
  return found;
}

function firstTag(block: string, tag: string): string {
  return nextElement(block, block.toLowerCase(), tag, 0)?.inner ?? "";
}

function attributes(tag: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    values[(match[1] ?? "").toLowerCase()] = match[2] ?? match[3] ?? "";
  }
  return values;
}

function linkTags(head: string): string[] {
  const lower = head.toLowerCase();
  const tags: string[] = [];
  let from = 0;
  for (;;) {
    const start = lower.indexOf("<link", from);
    if (start < 0) break;
    if (WORD.test(lower.charAt(start + 5))) {
      from = start + 1;
      continue;
    }
    const gt = lower.indexOf(">", start + 5);
    if (gt < 0) break;
    if (gt - start <= MAX_LINK_TAG) tags.push(head.slice(start, gt + 1));
    from = gt + 1;
  }
  return tags;
}

function atomLink(entry: string): string | null {
  const head = entry.split(/<(content|summary)\b/i)[0] ?? entry;
  const candidates: { href: string; rel: string; type: string }[] = [];
  for (const tag of linkTags(head)) {
    const attrs = attributes(tag);
    if (attrs.href) candidates.push({ href: attrs.href, rel: attrs.rel ?? "", type: attrs.type ?? "" });
  }
  const preferred =
    candidates.find((link) => link.rel === "alternate" && (!link.type || link.type.includes("html"))) ??
    candidates.find((link) => !link.rel || link.rel === "alternate") ??
    candidates[0];
  return preferred ? safeHttpUrl(preferred.href) : null;
}

/** Retire les blocs de contenu, où des liens internes précèdent parfois le vrai `<link>`. */
function withoutBodies(item: string): string {
  return removeBlocks(removeBlocks(item, "<description", "</description>"), "<content:encoded", "</content:encoded>");
}

/** Valeur qui suit `prefix` jusqu'à `stop` (première occurrence, insensible à la casse), en une passe. */
function valueAfter(block: string, prefix: string, stop: string): string {
  const start = block.toLowerCase().indexOf(prefix);
  if (start < 0) return "";
  const from = start + prefix.length;
  const end = block.indexOf(stop, from);
  return end > from ? block.slice(from, end) : "";
}

function rssLink(item: string): string | null {
  const head = withoutBodies(item);
  const text = cleanText(firstTag(head, "link") || firstTag(head, "guid"));
  return safeHttpUrl(text);
}

function published(block: string): string | null {
  const raw =
    firstTag(block, "pubDate") ||
    firstTag(block, "published") ||
    firstTag(block, "updated") ||
    firstTag(block, "dc:date") ||
    firstTag(block, "date");
  const fallback = raw ? "" : valueAfter(block, 'datetime="', '"') || valueAfter(block, "datetime=&quot;", "&");
  const parsed = Date.parse(cleanText(raw || fallback));
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString();
}

function summaryOf(block: string): string {
  const raw = firstTag(block, "description") || firstTag(block, "summary") || firstTag(block, "content");
  return clip(cleanText(raw), 420);
}

export function parseFeed(xml: string, feed: FeedConfig, now = Date.now()): WireItem[] {
  const document = xml.replace(/^\uFEFF/, "");
  const atom = /<feed[\s>]/i.test(document) && /<entry[\s>]/i.test(document);
  const chunks = atom ? blocks(document, "entry") : blocks(document, "item");
  const items: WireItem[] = [];
  const maxAge = (feed.maxDays ?? 14) * 24 * 60 * 60 * 1000;

  for (const chunk of chunks) {
    const title = cleanText(firstTag(chunk, "title"));
    const category = cleanText(firstTag(chunk, "category"));
    const url = atom ? atomLink(chunk) : rssLink(chunk);
    const publishedAt = published(chunk);
    if (!title || !url || !publishedAt) continue;
    if (isGuide(title, category)) continue;
    const summary = summaryOf(chunk);
    if (feed.filter && !feed.filter.test(`${title} ${summary} ${category}`)) continue;
    const age = now - Date.parse(publishedAt);
    if (age > maxAge || age < -6 * 60 * 60 * 1000) continue;
    items.push({
      id: fnv1a(canonicalUrl(url)),
      title,
      summary,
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

export function looksLikeFeed(xml: string): boolean {
  return /<(rss|feed|item|entry)\b/i.test(xml);
}
