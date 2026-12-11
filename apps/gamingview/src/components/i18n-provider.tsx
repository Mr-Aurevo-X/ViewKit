/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { translateTexts } from "@/lib/desktop";
import type { FeedLanguage, UiLang } from "@/lib/types";

type Phrase = { text: string; from: FeedLanguage };

type I18nValue = {
  ui: UiLang;
  phrase: (text: string, from: FeedLanguage) => string;
};

const memory = new Map<string, string>();

const I18nContext = createContext<I18nValue>({
  ui: "fr",
  phrase: (text) => text,
});

function keyOf(from: FeedLanguage, ui: UiLang, text: string): string {
  return `${from}|${ui}|${text}`;
}

export function I18nProvider({
  ui,
  items,
  fetchedAt,
  children,
}: {
  ui: UiLang;
  items: Phrase[];
  fetchedAt: string;
  children: ReactNode;
}) {
  const [tick, setTick] = useState(0);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const signature = items.map((item) => `${item.from}\t${item.text}`).join("\n");

  useEffect(() => {
    document.documentElement.lang = ui;
  }, [ui]);

  useEffect(() => {
    let alive = true;
    const missing: Phrase[] = [];
    const seen = new Set<string>();
    for (const item of itemsRef.current) {
      if (!item.text || item.from === ui) continue;
      const key = keyOf(item.from, ui, item.text);
      if (memory.has(key) || seen.has(key)) continue;
      seen.add(key);
      missing.push(item);
    }
    if (missing.length === 0) return;

    void (async () => {
      for (let index = 0; index < missing.length; index += 12) {
        if (!alive) return;
        const chunk = missing.slice(index, index + 12);
        try {
          const rows = await translateTexts(chunk.map((item) => ({ text: item.text, from: item.from, to: ui })));
          rows.forEach((row, rowIndex) => {
            const source = chunk[rowIndex];
            if (!source || !row.translated) return;
            memory.set(keyOf(source.from, ui, source.text), row.translated);
          });
        } catch {
          return;
        }
        if (alive) setTick((value) => value + 1);
      }
    })();

    return () => {
      alive = false;
    };
  }, [ui, signature, fetchedAt]);

  const value = useMemo<I18nValue>(() => {
    void tick;
    return {
      ui,
      phrase: (text, from) => {
        if (!text || from === ui) return text;
        return memory.get(keyOf(from, ui, text)) ?? text;
      },
    };
  }, [ui, tick]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
