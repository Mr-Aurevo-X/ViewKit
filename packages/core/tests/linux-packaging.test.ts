// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

// Garde-fous du portage Linux : CI sur Ubuntu seulement, Flatpak à permissions minimales.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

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
    // GNOME 49 est en fin de vie : runtime maintenu uniquement.
    assert.match(manifest, /^runtime-version: "51"$/m);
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
    // KDE rattache la fenêtre à son icône par sa classe (app_id Wayland, WM_CLASS X11).
    assert.match(desktop, new RegExp(`^StartupWMClass=${id.replace(/\./g, "\\.")}$`, "m"));
    const metainfo = read(`apps/${app}/packaging/flatpak/${id}.metainfo.xml`);
    assert.match(metainfo, new RegExp(`<id>${id.replace(/\./g, "\\.")}</id>`));
    assert.match(metainfo, /<project_license>GPL-3\.0-or-later<\/project_license>/);
  });
}

for (const [app, id] of APPS) {
  test(`${id} : icônes Linux au style des hubs, sans toucher aux icônes Windows/Android`, () => {
    const manifest = read(`apps/${app}/packaging/flatpak/${id}.yml`);
    const own = `apps/${app}/packaging/flatpak/${id}`;
    for (const size of [128, 256, 512]) {
      assert.ok(
        manifest.includes(`${own}-${size}.png \${FLATPAK_DEST}/share/icons/hicolor/${size}x${size}/apps/${id}.png`),
        `PNG ${size} manquant`,
      );
      const png = readFileSync(new URL(`../../../${own}-${size}.png`, import.meta.url));
      assert.equal(png.readUInt32BE(16), size);
      assert.equal(png.readUInt32BE(20), size);
    }
    assert.ok(manifest.includes(`${own}.svg \${FLATPAK_DEST}/share/icons/hicolor/scalable/apps/${id}.svg`));
    assert.doesNotMatch(manifest, /src-tauri\/icons|public\/favicon/);
    const svg = read(`${own}.svg`);
    assert.match(svg, /viewBox="0 0 128 128"/);
    assert.match(svg, /<rect width="128" height="128" rx="28" fill="#12141a"\/>/);
    assert.doesNotMatch(svg, /<text/);
  });
}

// WebKitGTK sans rendu DMABUF (contournement de l'erreur Wayland 71 avec NVIDIA, voir les
// manifests) ne peint pas le contenu d'une fenêtre transparente : sous Linux, la fenêtre doit
// être opaque. tauri.linux.conf.json ne s'applique qu'aux builds Linux ; Windows garde sa
// fenêtre transparente (coins arrondis du thème « void »).
for (const [app] of APPS) {
  test(`${app} : fenêtre opaque sous Linux, identique à Windows pour le reste`, () => {
    type Win = Record<string, unknown>;
    const base = JSON.parse(read(`apps/${app}/src-tauri/tauri.conf.json`)) as { app: { windows: Win[] } };
    const linux = JSON.parse(read(`apps/${app}/src-tauri/tauri.linux.conf.json`)) as { app: { windows: Win[] } };
    assert.equal(base.app.windows[0].transparent, true);
    assert.equal(linux.app.windows.length, base.app.windows.length);
    assert.deepEqual(linux.app.windows[0], { ...base.app.windows[0], transparent: false });
  });
}

// Fenêtre opaque sous Linux : pas de coins arrondis ni de marge transparente, sinon le fond
// sombre de la WebView apparaît derrière le cadre. Marqué par data-platform="linux", que seule
// la fenêtre desktop Linux reçoit ; Windows et Android gardent leurs coins arrondis transparents.
for (const [app] of APPS) {
  test(`${app} : sous Linux le cadre remplit la fenêtre rectangulaire, dans tous les thèmes`, () => {
    const main = read(`apps/${app}/src/main.tsx`);
    assert.match(main, /squareWindowPlatform\(inDesktop\(\)\)/);
    assert.match(main, /dataset\.platform = /);
    const css = read(`apps/${app}/src/styles.css`);
    const at = css.indexOf('html[data-platform="linux"],');
    assert.ok(at > css.indexOf('html[data-theme="void"] .app {'), "règles Linux après celles du thème void");
    const block = css.slice(at);
    assert.match(block, /html\[data-platform="linux"\] #root \{ background: var\(--paper\); \}/);
    assert.match(block, /html\[data-platform="linux"\]:not\(\.window-max\) \.app \{ border-radius: 0; border-right: 0; \}/);
    assert.match(block, /html\[data-platform="linux"\] \.void-frame \{ border-radius: 0; \}/);
    // Aucun sélecteur de thème : la règle vaut pour void, clair et journal.
    assert.doesNotMatch(block.split("\n").slice(0, 6).join("\n"), /data-theme/);
  });
}

// Sans classe fixée, GTK nomme la fenêtre d'après le binaire (« cryptoview ») et la barre des
// tâches ne la rattache pas au .desktop. Le code fixe la classe sous Linux seulement, avant GTK ;
// glib n'est une dépendance que de la cible Linux : Windows et Android ne changent pas.
for (const [app, id] of APPS) {
  test(`${id} : le .desktop déclare la classe de fenêtre fixée par le code`, () => {
    const lib = read(`apps/${app}/src-tauri/src/lib.rs`);
    const fixed = /^pub const LINUX_WINDOW_CLASS: &str = "([^"]+)";$/m.exec(lib)?.[1];
    assert.equal(fixed, id);
    const desktop = read(`apps/${app}/packaging/flatpak/${id}.desktop`);
    assert.deepEqual([...desktop.matchAll(/^StartupWMClass=(.*)$/gm)].map((match) => match[1]), [fixed]);
    assert.match(lib, /#\[cfg\(target_os = "linux"\)\]\n    set_linux_window_class\(\);\n    tauri::Builder::default\(\)/);
    assert.match(lib, /fn set_linux_window_class\(\) \{\n    glib::set_prgname\(Some\(LINUX_WINDOW_CLASS\)\);\n\}/);
    const cargo = read(`apps/${app}/src-tauri/Cargo.toml`);
    const common = cargo.slice(cargo.indexOf("[dependencies]"), cargo.indexOf("\n[", cargo.indexOf("[dependencies]") + 1));
    assert.doesNotMatch(common, /^glib =/m);
    assert.match(cargo, /^\[target\.'cfg\(target_os = "linux"\)'\.dependencies\]\nglib = "0\.22"$/m);
  });
}

test("aucun format Linux autre que Flatpak dans les bundles Tauri", () => {
  for (const [app] of APPS) {
    const conf = JSON.parse(read(`apps/${app}/src-tauri/tauri.conf.json`)) as { bundle: { targets: string } };
    assert.equal(conf.bundle.targets, "nsis");
  }
});
