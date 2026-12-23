/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { UpdatePhase } from "@/lib/updates";
import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { t } from "@/i18n";
import type { UiLang } from "@/lib/types";

function inDesktop(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function TitleBar({
  view,
  ui,
  update,
  onOpenUpdate,
}: {
  view: string;
  ui: UiLang;
  update: UpdatePhase;
  onOpenUpdate: () => void;
}) {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!inDesktop()) return;
    let stopped = false;
    let unlisten = () => {};
    const win = getCurrentWindow();
    const sync = async () => {
      const value = await win.isMaximized();
      if (stopped) return;
      setMaximized(value);
      document.documentElement.classList.toggle("window-max", value);
    };
    void sync();
    void win.onResized(() => {
      void sync();
    }).then((stop) => {
      unlisten = stop;
    });
    return () => {
      stopped = true;
      unlisten();
      document.documentElement.classList.remove("window-max");
    };
  }, []);

  async function run(action: "min" | "max" | "close") {
    if (!inDesktop()) return;
    const win = getCurrentWindow();
    if (action === "min") await win.minimize();
    if (action === "close") await win.close();
    if (action === "max") {
      await win.toggleMaximize();
      const value = await win.isMaximized();
      setMaximized(value);
      document.documentElement.classList.toggle("window-max", value);
    }
  }

  return (
    <div className="titlebar" role="toolbar" aria-label="PluriView">
      <div className="titlebar-drag" data-tauri-drag-region>
        <img src="/favicon.svg" width={16} height={16} alt="" />
        <strong>PluriView</strong>
        <span className="titlebar-sep" aria-hidden="true">
          ·
        </span>
        <span className="titlebar-view">{view}</span>
      </div>
      {update.phase === "available" ? (
        <button type="button" className="titlebar-update" onClick={onOpenUpdate}>
          {t(ui, "updateChip", { version: update.version })}
        </button>
      ) : null}
      <div className="titlebar-controls">
        <button type="button" aria-label={t(ui, "winMin")} onClick={() => void run("min")}>
          MIN
        </button>
        <button type="button" aria-label={maximized ? t(ui, "winRestore") : t(ui, "winMax")} onClick={() => void run("max")}>
          MAX
        </button>
        <button type="button" className="titlebar-close" aria-label={t(ui, "winClose")} onClick={() => void run("close")}>
          {t(ui, "winClose")}
        </button>
      </div>
    </div>
  );
}
