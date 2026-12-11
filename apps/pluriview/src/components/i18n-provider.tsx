/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { translateTexts } from "@/lib/desktop";
import type { FeedLanguage, UiLang } from "@/lib/types";

export type Phrase = { text: string; from: FeedLanguage };

type I18nValue = {
  ui: UiLang;
  /** Traduction déjà demandée et reçue, sinon null. Rien n'est traduit d'office. */
  translation: (text: string, from: FeedLanguage) => string | null;
  /** Demande la traduction de ces textes. Renvoie false si rien n'a pu être traduit. */
  translate: (items: Phrase[]) => Promise<boolean>;
};

const memory = new Map<string, string>();

const I18nContext = createContext<I18nValue>({
  ui: "fr",
  translation: () => null,
  translate: async () => false,
});

function keyOf(from: FeedLanguage, ui: UiLang, text: string): string {
  return `${from}|${ui}|${text}`;
}

export function I18nProvider({ ui, children }: { ui: UiLang; children: ReactNode }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    document.documentElement.lang = ui;
  }, [ui]);

  const translate = useCallback(
    async (items: Phrase[]) => {
      const missing = items.filter((item) => item.text && item.from !== ui && !memory.has(keyOf(item.from, ui, item.text)));
      if (missing.length === 0) return true;
      let any = false;
      for (let index = 0; index < missing.length; index += 12) {
        const chunk = missing.slice(index, index + 12);
        try {
          const rows = await translateTexts(chunk.map((item) => ({ text: item.text, from: item.from, to: ui })));
          rows.forEach((row, rowIndex) => {
            const source = chunk[rowIndex];
            if (!source || !row.translated) return;
            memory.set(keyOf(source.from, ui, source.text), row.translated);
            any = true;
          });
        } catch {
          break;
        }
      }
      setTick((value) => value + 1);
      return any;
    },
    [ui],
  );

  const value = useMemo<I18nValue>(() => {
    void tick;
    return {
      ui,
      translation: (text, from) => (!text || from === ui ? null : memory.get(keyOf(from, ui, text)) ?? null),
      translate,
    };
  }, [ui, tick, translate]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
