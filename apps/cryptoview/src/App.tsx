// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { t } from "@/i18n";
import { STORAGE_KEY, loadSettings } from "@/lib/settings";
import { readerFeeds } from "@/lib/reader-store";
import { loadWire } from "@/lib/wire";
import type { UiLang, WirePayload } from "@/lib/types";
import { APP_VERSION } from "@/lib/appVersion";

function bootUi(): UiLang {
  if (typeof window === "undefined") return "fr";
  return loadSettings(localStorage.getItem(STORAGE_KEY)).ui;
}

function Booting() {
  const ui = bootUi();
  return (
    <main className="app">
      <header className="masthead">
        <div className="masthead-inner">
          <div className="nameplate">
            <p className="eyebrow">{t(ui, "eyebrow")}</p>
            <h1>
              CryptoView <span className="app-version">v{APP_VERSION}</span>
            </h1>
          </div>
        </div>
      </header>
      <p className="banner">{t(ui, "boot")}</p>
      <div className="shell">
        <main>
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </main>
      </div>
    </main>
  );
}

export function App() {
  const [wire, setWire] = useState<WirePayload | null>(null);

  useEffect(() => {
    let alive = true;
    loadWire(false, readerFeeds())
      .then((payload) => {
        if (alive) setWire(payload);
      })
      .catch(() => {
        if (!alive) return;
        setWire({
          generatedAt: new Date().toISOString(),
          fetchedAt: new Date().toISOString(),
          stale: true,
          notice: "Aucune source n'a répondu.",
          windowDays: 14,
          stories: [],
          analyses: [],
          health: [],
        });
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!wire) return <Booting />;
  return <AppShell initial={wire} />;
}
