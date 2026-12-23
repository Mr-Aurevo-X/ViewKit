// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { sourceError, t } from "@/i18n";
import { checksUpdatesByDefault } from "@viewkit/core";
import { checkUpdate, inDesktop, onLinux, setUpdateCheck, updateFailure, type UpdateInfo } from "@/lib/desktop";


export function UpdateSettings() {
  const { ui } = useI18n();
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  // Sous Linux la vérification est opt-in : décochée tant que le backend n'a pas répondu.
  const [enabled, setEnabled] = useState(checksUpdatesByDefault());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: "updFailed" | "updNotSaved"; raw: string } | null>(null);

  useEffect(() => {
    if (!inDesktop()) return;
    checkUpdate(false)
      .then((next) => {
        if (!next) return;
        setEnabled(next.enabled);
        if (next.latest || next.error) setInfo(next);
      })
      .catch(() => undefined);
  }, []);

  if (!inDesktop()) return null;

  async function toggle(next: boolean) {
    setError(null);
    try {
      setEnabled(await setUpdateCheck(next));
    } catch (reason) {
      setError({ key: "updNotSaved", raw: String(reason ?? "") });
    }
  }

  async function now() {
    setBusy(true);
    setError(null);
    try {
      setInfo(await checkUpdate(true));
    } catch (reason) {
      setError({ key: "updFailed", raw: String(reason ?? "") });
    } finally {
      setBusy(false);
    }
  }

  function failure(raw: string): string {
    const found = updateFailure(raw);
    return found.key === "updNoRelease" ? t(ui, "updNoRelease") : t(ui, "updFailed", { error: sourceError(found.error, ui) });
  }

  return (
    <fieldset>
      <legend>{t(ui, "updTitle")}</legend>
      <label className="check">
        <input type="checkbox" checked={enabled} onChange={(event) => void toggle(event.target.checked)} />
        {t(ui, "updToggle")}
      </label>
      <p className="note">{t(ui, onLinux() ? "updHintLinux" : "updHint")}</p>
      <button type="button" onClick={() => void now()} disabled={busy}>
        {busy ? t(ui, "updChecking") : t(ui, "updNow")}
      </button>
      {info?.error ? <p className="note">{failure(info.error)}</p> : null}
      {info && !info.error && info.newer && info.url ? (
        <p className="note">
          {t(ui, "updAvailable", { latest: info.latest ?? "", current: info.current })}{" "}
          <a href={info.url} target="_blank" rel="noreferrer noopener">
            {t(ui, "updDownload")}
          </a>
        </p>
      ) : null}
      {info && !info.error && !info.newer && info.latest ? <p className="note">{t(ui, "updUpToDate", { current: info.current })}</p> : null}
      {error ? <p className="note">{t(ui, error.key, { error: sourceError(error.raw, ui) })}</p> : null}
    </fieldset>
  );
}
