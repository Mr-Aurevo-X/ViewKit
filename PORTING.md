# Linux port of CryptoView, GamingView and PluriView

Branch `port/linux`. Goal: run the three apps on Linux, shipped **as Flatpak only**,
without breaking Windows (NSIS) or Android. There is still one code base: the
platform is chosen at build time (`cfg(target_os)`) and at run time (the WebView
user agent). There is no fork.

## What the three apps share

| Where | What |
| --- | --- |
| `crates/viewkit-platform` (Rust, no Tauri dependency) | Build platform (`CURRENT_OS`), update channel, folder of the shared setting `Mr-Aurevo-X/user-settings.json`, atomic read and write of that setting, cache folder choice. Unit tests simulate the Windows, Linux, Flatpak and Android environments. |
| `packages/core/src/platform.ts` | `detectPlatform` (WebView2, WebKitGTK, Android, WKWebView), `updateChannelFor`, `canCheckReleases`, `checksUpdatesByDefault`, `releasesRepo`. |
| `packaging/build-flatpak.sh` | Local Flatpak build of one app (`cryptoview`, `gamingview` or `pluriview`). |

Each backend (`apps/*/src-tauri`) depends on `viewkit-platform` through a relative
path. Most of the network code (SSRF guards, capped reads, translation) stays in each
`lib.rs`: it does not depend on the platform, and moving it was not part of the port.

## Windows dependencies and their Linux equivalents

| # | Windows dependency | Where | Linux equivalent |
| --- | --- | --- | --- |
| 1 | `bundle.targets: "nsis"` (NSIS installer) | `apps/*/src-tauri/tauri.conf.json` | Unchanged for Windows. Linux: Flatpak, built outside `tauri bundle` (`cargo build --release --features tauri/custom-protocol` in the GNOME SDK). No AppImage, deb or rpm. |
| 2 | `#![windows_subsystem = "windows"]` | `apps/*/src-tauri/src/main.rs` | Already under `cfg_attr(not(debug_assertions), …)` and has no effect off Windows. Nothing to change. |
| 3 | `%LOCALAPPDATA%\Mr-Aurevo-X\user-settings.json` (shared setting) | `apps/cryptoview/src-tauri/src/lib.rs` | `viewkit_platform::suite_settings_path`. Windows: `%LOCALAPPDATA%` (unchanged). Linux: `$XDG_CONFIG_HOME/Mr-Aurevo-X/`, else `~/.config/Mr-Aurevo-X/` (a relative value is ignored, per the XDG spec). Inside Flatpak: `HOST_XDG_CONFIG_HOME`, else `~/.config`, the folder exposed by `--filesystem=xdg-config/Mr-Aurevo-X:create`. Android: the app's private folder (unchanged). It is the same file as Linux Command and the hubs use. |
| 4 | Caches (feeds, translations, prices, quotes) in `app_data_dir` (`%APPDATA%\<id>`) | `apps/*/src-tauri/src/lib.rs` | `viewkit_platform::cache_root`. Linux: `$XDG_CACHE_HOME/<id>` (`app_cache_dir`). Windows and Android: `app_data_dir`, as before. The WebView data (`localStorage` with settings and follows) stays in `$XDG_DATA_HOME/<id>`, the Tauri and WebKitGTK default. Inside Flatpak, these folders live in `~/.var/app/<app-id>/`. |
| 5 | Version check against `<App>-Releases` (Windows installers): GitHub API for CryptoView, `latest.json` for GamingView and PluriView | `lib.rs`, `src/lib/updates.ts`, `update-settings.tsx` | On Linux the check reads **`<App>-Linux`** (`cfg(target_os = "linux")` in Rust, `releasesRepo` in TypeScript). Same hosts (github.com, api.github.com), same read-only request off the UI thread, same 8 s timeout. The check is **opt-in**: off by default on Linux (`update_check_default`, `checksUpdatesByDefault`); it runs on click or once turned on. The button opens the release page; the help text points to `flatpak update` or the software centre. Nothing is downloaded or installed, and no `.exe` is ever offered. A 404 (repository still private or empty) shows a clear, non-blocking message. |
| 6 | Installer download (`*-setup.exe`) | `scripts/release-manifest.mjs`, `publish-release.mjs` | Windows-only scripts, left as they are. On Linux, Flatpak handles updates. No Linux publishing script was added (see "Left to do"). |
| 7 | `scripts/build-installer.mjs` (`shell: process.platform === "win32"`, `--remap-path-prefix`) | all three apps | Already portable. Not used on Linux: the Flatpak is built in `/run/build/<app>` and contains no personal path. |
| 8 | `scripts/build-android.mjs`: `ANDROID_HOME ?? %LOCALAPPDATA%\Android\Sdk` | PluriView | Already falls back to `homedir()`. On Linux, set `ANDROID_HOME` (`~/Android/Sdk`). Unchanged. |
| 9 | `scripts/scan-build-paths.mjs` (looks for `gamingview.exe`) | GamingView | Windows and APK check tool, unchanged. |
| 10 | `LANCER.bat` | all three apps | `LANCER.sh` added (same role: `npm install` if needed, then `npm run desktop`). |
| 11 | WebView2 (Windows engine) | Tauri | WebKitGTK 4.1 (`webkit2gtk-4.1`), from the GNOME 51 runtime in the Flatpak and from the system in development. The CSP and every feature used work the same (checked screen by screen). In the Flatpak, `WEBKIT_DISABLE_DMABUF_RENDERER=1` avoids a Wayland protocol error (`Error 71`) seen with the NVIDIA driver; for this reason the window is opaque on Linux (`tauri.linux.conf.json`). |
| 12 | Custom title bar (`decorations: false`, `transparent`, `shadow`) | `tauri.conf.json`, `title-bar.tsx` | Kept. On Linux, minimise, maximise, close and drag work (checked). `shadow` has no effect on Linux; the CSS rounded corners stay. |
| 13 | Platform detection with `/Android/` in the user agent | `desktop.ts`, `platform.ts` | Replaced by `detectPlatform` from `@viewkit/core`, which tells Windows, Linux and Android apart. Android is tested first, because its user agent contains "Linux". |
| 14 | Windows CI (`windows.yml`, `workflow_dispatch`) | `.github/workflows` | Unchanged and **not triggered**. `ci-linux.yml` added (Ubuntu): `npm run check`, `cargo test` of the shared crate and of the three backends, `desktop-file-validate` and `appstreamcli validate`. |
| 15 | Registry, PowerShell, Windows services, direct WinAPI | — | Not used anywhere in the apps. |

## Flatpak

- App IDs (approved): `org.mraurevox.CryptoView`, `org.mraurevox.GamingView`,
  `org.mraurevox.PluriView`. The Tauri identifier `be.*.desktop` does not change, so
  the Windows and Android data folders stay where they are. On Linux the window class
  (Wayland `app_id`, X11 `WM_CLASS`) is set to the app ID before GTK starts
  (`LINUX_WINDOW_CLASS` in `src-tauri/src/lib.rs`), and the `.desktop` file declares
  `StartupWMClass=<app-id>`, so the task bar attaches the window to its icon.
- Files: `apps/<app>/packaging/flatpak/<app-id>.{yml,desktop,metainfo.xml}`, licence files,
  and Linux-only icons in the suite's hub style (`<app-id>.svg` plus `<app-id>-{128,256,512}.png`
  made from it with `rsvg-convert`). The Windows and Android icons in `src-tauri/icons` are
  unchanged. The metainfo
  `project_license` is `GPL-3.0-or-later`, the licence of the Windows apps.
- Runtime `org.gnome.Platform//51` (WebKitGTK, GTK 3), SDK with the `rust-stable` and
  `node22` extensions (branch 26.08).
- Permissions, locked by `packages/core/tests/linux-packaging.test.ts`:
  - `--share=ipc`, `--socket=wayland`, `--socket=fallback-x11`, `--device=dri`: window and GPU rendering for WebKitGTK;
  - `--share=network`: these are feed readers (RSS, CoinGecko, alternative.me, Pricify, Yahoo Finance, ECB, MyMemory), plus the opt-in version check;
  - `--filesystem=xdg-config/Mr-Aurevo-X:create`: only the suite's shared setting;
  - nothing else: no home access, no session bus, no `org.freedesktop.Flatpak`. Links open through the OpenURI portal.
- Local build: `packaging/build-flatpak.sh <app> [--install]`. The build has network
  access (`npm ci` and `cargo`, with versions pinned by the lock files), like the
  manifests of the Linux hubs. Flathub would need offline sources
  (`flatpak-node-generator`, `flatpak-cargo-generator`). That is not done: no
  publication is planned.

## Parity gaps

| Gap | Reason |
| --- | --- |
| Version check off by default on Linux, on by default on Windows | Product decision: Flatpak is the update channel, the check is an extra (opt-in). |
| The Linux check fails while `<App>-Linux` is private or empty | GitHub answers 404. The apps show "No public Linux release yet" (CryptoView) or "No version has been published online yet" (GamingView, PluriView), without blocking. |
| CryptoView follows the shared `checkGithubUpdates` setting | If another Mr-Aurevo-X tool (Linux Command, the hubs) already wrote `"checkGithubUpdates": true` to `~/.config/Mr-Aurevo-X/user-settings.json`, CryptoView treats the check as on, since it is the same shared setting. That is the case on the test machine, where Linux Command writes the field as `true` by default. To confirm: keep the shared setting, or use a ViewKit-only key on Linux. |
| No automatic update inside the app | Same as on Windows: nothing installs itself, Flatpak handles it. |
| Window `shadow` has no effect on Linux | Tauri and GTK limitation. |
| Opaque window on Linux (transparent on Windows) | Without the DMABUF renderer (the `Error 71` workaround), WebKitGTK paints almost nothing in a transparent window: only the wallpaper shows through. `src-tauri/tauri.linux.conf.json` sets `transparent: false` for Linux builds only. So on Linux only, `<html data-platform="linux">` (set at start-up by `squareWindowPlatform`) turns the frame square, edge to edge, in every theme; the thin theme border stays. |

## Windows and Android status

- Windows and Android code is unchanged, except for two points:
  - paths now come from `viewkit-platform`, with the same values as before on Windows (`%LOCALAPPDATA%`, `app_data_dir`) and on Android (private folder);
  - `check_update` responses gain a `channel` field, which the front end ignores outside Linux.
- Android detection in the front end goes through `detectPlatform`, with the same rule (`/\bAndroid\b/`).
- Checked without a Windows runner (the Windows CI was not run: no credit left):
  - TypeScript tests of the three apps and the core (`npm run check`);
  - `cargo test` of the three backends and the shared crate, on Linux;
  - `cargo clippy --target x86_64-pc-windows-msvc -D warnings` of the shared crate;
  - review of every `cfg(target_os)`: the `RELEASES_REPO` and `UPDATE_URL` constants, whose `not(linux)` branch keeps the original value, tested by `releases_repo_matches_the_platform` and `update_manifest_matches_the_platform`.
- **Not checked**: `cargo check --target x86_64-pc-windows-msvc` of the full apps.
  `ring` needs the Windows SDK headers, which this Linux machine does not have. Run
  `cargo test` (or GamingView's `npm run verify`) on a Windows machine before merging.

## Left to do (outside this branch)

1. Publish the Flatpaks to `<App>-Linux`, with a `latest.json` whose
   `linux-x86_64` entry points to the release. Making those repositories public is the owner's call.
2. Offline sources, if Flathub is a goal.
3. Run `cargo test` and `npm run verify` once on Windows before merging.
