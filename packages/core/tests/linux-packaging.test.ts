// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

// Garde-fous du portage Linux : CI sur Ubuntu seulement, Flatpak à permissions minimales.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

const APPS = [
  ["cryptoview", "org.mraurevox.CryptoView"],
  ["gamingview", "org.mraurevox.GamingView"],
  ["pluriview", "org.mraurevox.PluriView"],
] as const;

test("le job CI Linux tourne sur Ubuntu, jamais sur un runner Windows", () => {
  const ci = read(".github/workflows/ci-linux.yml");
  assert.match(ci, /runs-on: ubuntu-latest/);
  assert.doesNotMatch(ci, /windows-latest|self-hosted/);
  assert.match(ci, /cargo test --manifest-path crates\/viewkit-platform\/Cargo\.toml/);
  assert.match(ci, /^permissions:\n  contents: read$/m);
});

for (const [app, id] of APPS) {
  test(`${id} : Flatpak à permissions minimales`, () => {
    const manifest = read(`apps/${app}/packaging/flatpak/${id}.yml`);
    assert.match(manifest, new RegExp(`^app-id: ${id.replace(/\./g, "\\.")}$`, "m"));
    assert.match(manifest, /^runtime: org\.gnome\.Platform$/m);
    const args = manifest.slice(manifest.indexOf("finish-args:"), manifest.indexOf("modules:"));
    const all = [...args.matchAll(/^\s+- (--\S+)/gm)].map((match) => match[1]);
    // Les --env= ne donnent aucun accès ; seul le contournement dmabuf de WebKitGTK est admis.
    assert.deepEqual(all.filter((arg) => arg.startsWith("--env=")), ["--env=WEBKIT_DISABLE_DMABUF_RENDERER=1"]);
    const granted = all.filter((arg) => !arg.startsWith("--env="));
    assert.deepEqual(granted.sort(), [
      "--device=dri",
      "--filesystem=xdg-config/Mr-Aurevo-X:create",
      "--share=ipc",
      "--share=network",
      "--socket=fallback-x11",
      "--socket=wayland",
    ]);
    // Le binaire est construit en mode production (pas de serveur de dev).
    assert.match(manifest, /--features tauri\/custom-protocol/);
    const desktop = read(`apps/${app}/packaging/flatpak/${id}.desktop`);
    assert.match(desktop, new RegExp(`^Icon=${id.replace(/\./g, "\\.")}$`, "m"));
    assert.match(desktop, new RegExp(`^Exec=${app}$`, "m"));
    const metainfo = read(`apps/${app}/packaging/flatpak/${id}.metainfo.xml`);
    assert.match(metainfo, new RegExp(`<id>${id.replace(/\./g, "\\.")}</id>`));
    assert.match(metainfo, /<project_license>GPL-3\.0-or-later<\/project_license>/);
  });
}

test("aucun format Linux autre que Flatpak dans les bundles Tauri", () => {
  for (const [app] of APPS) {
    const conf = JSON.parse(read(`apps/${app}/src-tauri/tauri.conf.json`)) as { bundle: { targets: string } };
    assert.equal(conf.bundle.targets, "nsis");
  }
});
