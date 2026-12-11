/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { useCallback, useEffect, useState } from "react";
import { APP_VERSION } from "./appVersion";
import { checkUpdate, inDesktop, onMobile } from "./desktop";
import { decideUpdate, everyMs, type UpdateEvery, type UpdatePhase } from "./updates";

export function useUpdates(every: UpdateEvery): { phase: UpdatePhase; check: () => void } {
  const [phase, setPhase] = useState<UpdatePhase>({ phase: "idle" });

  const check = useCallback(() => {
    // Sur Android, l'APK se range ailleurs que les versions Windows : pas de vérification.
    if (!inDesktop() || onMobile()) return;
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
