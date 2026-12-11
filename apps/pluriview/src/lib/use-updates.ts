/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { useCallback, useEffect, useState } from "react";
import { APP_VERSION } from "./appVersion";
import { checkUpdate, inDesktop } from "./desktop";
import { isAndroid } from "./platform";
import { decideUpdate, everyMs, type UpdateEvery, type UpdatePhase } from "./updates";

export function useUpdates(every: UpdateEvery): { phase: UpdatePhase; check: () => void } {
  const [phase, setPhase] = useState<UpdatePhase>({ phase: "idle" });

  const check = useCallback(() => {
    // Les releases publiques sont pour Windows : l'APK Android se met à jour à la main.
    if (!inDesktop() || isAndroid()) return;
    setPhase({ phase: "checking" });
    void checkUpdate()
      .then((response) => setPhase(decideUpdate(APP_VERSION, response)))
      .catch(() => setPhase({ phase: "error", code: "network" }));
  }, []);

  useEffect(() => {
    if (every === "off") return;
    const first = window.setTimeout(check, 4_000);
    const gap = everyMs(every);
    const timer = gap ? window.setInterval(check, gap) : null;
    return () => {
      window.clearTimeout(first);
      if (timer) window.clearInterval(timer);
    };
  }, [every, check]);

  return { phase, check };
}
