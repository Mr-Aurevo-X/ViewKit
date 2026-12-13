// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { test } from "node:test";
import assert from "node:assert/strict";
import { canCheckReleases, checksUpdatesByDefault, detectPlatform, releasesRepo, squareWindowPlatform, updateChannelFor } from "../src/platform.ts";

const WEBVIEW2 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0";
const WEBKITGTK = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 16; CPH2493 Build/AP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/158.0 Mobile Safari/537.36";
const WKWEBVIEW = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)";

test("detectPlatform reconnaît chaque WebView", () => {
  assert.equal(detectPlatform(WEBVIEW2), "windows");
  assert.equal(detectPlatform(WEBKITGTK), "linux");
  assert.equal(detectPlatform(ANDROID), "android");
  assert.equal(detectPlatform(WKWEBVIEW), "macos");
  assert.equal(detectPlatform(""), "other");
});

test("Android passe avant Linux (son user-agent contient « Linux »)", () => {
  assert.equal(detectPlatform("Mozilla/5.0 (Linux; Android 10; K)"), "android");
});

test("le canal de mise à jour suit la plateforme", () => {
  assert.equal(updateChannelFor("windows"), "github");
  assert.equal(updateChannelFor("linux"), "flatpak");
  assert.equal(updateChannelFor("android"), "manual");
  assert.equal(updateChannelFor("macos"), "manual");
  assert.equal(updateChannelFor("other"), "manual");
});

test("Windows et Linux peuvent lire leurs releases, jamais Android", () => {
  assert.equal(canCheckReleases("windows"), true);
  assert.equal(canCheckReleases("linux"), true);
  assert.equal(canCheckReleases("android"), false);
  assert.equal(canCheckReleases("other"), false);
});

test("sous Linux la vérification est opt-in", () => {
  assert.equal(checksUpdatesByDefault("windows"), true);
  assert.equal(checksUpdatesByDefault("linux"), false);
  assert.equal(checksUpdatesByDefault(detectPlatform(WEBKITGTK)), false);
});

test("chaque plateforme lit son propre dépôt de releases", () => {
  assert.equal(releasesRepo("Mr-Aurevo-X", "PluriView", "windows"), "Mr-Aurevo-X/PluriView-Releases");
  assert.equal(releasesRepo("Mr-Aurevo-X", "PluriView", "linux"), "Mr-Aurevo-X/PluriView-Linux-Releases");
  assert.equal(releasesRepo("Mr-Aurevo-X", "GamingView", "other"), "Mr-Aurevo-X/GamingView-Releases");
});

test("seule la fenêtre desktop Linux est marquée pour un cadre rectangulaire", () => {
  assert.equal(squareWindowPlatform(true, WEBKITGTK), "linux");
  assert.equal(squareWindowPlatform(true, WEBVIEW2), undefined);
  assert.equal(squareWindowPlatform(true, ANDROID), undefined);
  assert.equal(squareWindowPlatform(true, WKWEBVIEW), undefined);
  // Version web dans un navigateur Linux : pas de fenêtre Tauri, rien à changer.
  assert.equal(squareWindowPlatform(false, WEBKITGTK), undefined);
});
