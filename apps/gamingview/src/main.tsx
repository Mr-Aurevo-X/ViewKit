/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";
import { squareWindowPlatform } from "@viewkit/core";
import { inDesktop, onMobile } from "./lib/desktop";

if (onMobile()) document.documentElement.classList.add("mobile");

// Les liens externes s'ouvrent dans le navigateur du système : la fenêtre Tauri ignore target="_blank".
if (inDesktop()) {
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(anchor instanceof HTMLAnchorElement)) return;
    let url: URL;
    try {
      url = new URL(anchor.href);
    } catch {
      return;
    }
    if (url.protocol !== "https:" || url.origin === window.location.origin) return;
    event.preventDefault();
    void import("@tauri-apps/plugin-opener").then(({ openUrl }) => openUrl(url.toString()));
  });
}

// Fenêtre opaque sous Linux : cadre sans coins arrondis (voir styles.css).
const squarePlatform = squareWindowPlatform(inDesktop());
if (squarePlatform) document.documentElement.dataset.platform = squarePlatform;

const root = document.getElementById("root");
if (!root) throw new Error("Racine introuvable");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
