# Releasing a View app

The code stays in this private repository. Installers are published on each app's public release repository:

| App | Release repository |
|-----|--------------------|
| PluriView | [Mr-Aurevo-X/PluriView-Releases](https://github.com/Mr-Aurevo-X/PluriView-Releases) |
| CryptoView | [Mr-Aurevo-X/CryptoView-Releases](https://github.com/Mr-Aurevo-X/CryptoView-Releases) |
| GamingView | [Mr-Aurevo-X/GamingView-Releases](https://github.com/Mr-Aurevo-X/GamingView-Releases) |

Publish only on the owner's request. The CI never publishes anything.

## Before any release

1. Everything is committed and pushed. `npm run release` refuses to publish otherwise (see below).
2. From the repository root: `npm run check` (core and the three apps) is green.
3. In the app folder: `cd src-tauri && cargo test` is green. GamingView has `npm run verify`, which chains `check`, `build`, `cargo test`, `installer` and `scripts/scan-build-paths.mjs` (no build-machine path left in the executable or the APK library).

## Bump the version

In the app folder, set the same version in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and `src/lib/appVersion.ts`. A test checks that they match. GamingView also updates `CHANGELOG.md`.

## Build the installer

```bat
npm run installer
```

This runs `node scripts/build-installer.mjs --bundles nsis`. The script passes its arguments to `tauri build` and rewrites build-machine paths (project folder, `CARGO_HOME`, `RUSTUP_HOME`, home folder) with `--remap-path-prefix`, so no local path or user name stays in the executable. Paths are computed on the machine that builds; nothing is hard-coded. Never call `tauri build` directly for a distributed installer.

The installer lands in `src-tauri/target/release/bundle/nsis/` and ships the legal texts (`LICENSE`, `LICENSE.fr.md`, `NOTICE`, `THIRD_PARTY_NOTICES.md`, `TRADEMARK.md`, `PRIVACY.md`, `TERMS.md` and the font licenses) in a `legal/` folder next to the app.

## Publish

### PluriView and GamingView

```bat
npm run release
```

`npm run release` chains:

1. `node scripts/publish-release.mjs --preflight`: refuses to go on if the working tree has uncommitted or untracked changes, if the branch has no upstream, or if `HEAD` is not pushed.
2. `npm run installer`.
3. `node scripts/release-manifest.mjs`: writes `latest.json`, read by the installed app to check for a newer version.
4. `node scripts/publish-release.mjs`: runs the same git check again, then creates the `vX.Y.Z` release with `gh` on the release repository, with the installer and `latest.json`. It refuses a tag that already exists.

You must be logged in to `gh` (`gh auth status`).

### CryptoView

CryptoView has no release script. Its update check reads the latest release of `CryptoView-Releases` through `api.github.com`, so no `latest.json` is needed. After the checks above, `npm run installer`, then create the `vX.Y.Z` release on `Mr-Aurevo-X/CryptoView-Releases` with the installer attached.

## Android (sideloaded APK)

- PluriView: `npm run android` builds a signed arm64 APK in `dist-android/` through `scripts/build-android.mjs`. The signing key stays outside the repository: `~/.mr-aurevo-x/android/pluriview/android-keystore.properties` by default, or `PLURIVIEW_ANDROID_KEYSTORE`.
- GamingView: `npm run android` builds an unsigned arm64 APK through `scripts/build-installer.mjs android`, then `zipalign` and `apksigner` (build-tools 36). The APK is not attached to the Windows releases.
- CryptoView: `npm run android` builds an arm64 APK through `scripts/build-installer.mjs android`, signed with `CRYPTOVIEW_ANDROID_KEYSTORE`, `src-tauri/gen/android/keystore.properties` or, by default, `~/.mr-aurevo-x/android/cryptoview-keystore.properties`.

If a properties file's `storeFile` points to a folder that no longer exists, the build uses the key file of the same name next to the properties file.

Prerequisites: Android SDK, NDK, JDK 21 and the `aarch64-linux-android` Rust target, with `ANDROID_HOME` and `NDK_HOME` set. On Android the apps have no title bar and do not check for updates. The Gradle wrapper jar is not tracked: run `gradle wrapper --gradle-version 9.9.2` in `apps/<app>/src-tauri/gen/android` (or `npm run tauri android init`) before the first Android build.

## Continuous integration

- `.github/workflows/ci-<app>.yml` and `ci-core.yml`: one `check` job on Ubuntu (`npm ci`, `npm run check`, `npm run build`), only when the app, the core or the dependencies change. A new push cancels the running one.
- `.github/workflows/windows.yml`: Windows build (`cargo test`, then `scripts/build-installer.mjs`), started by hand only, because Windows minutes cost more. Bundles are attached as `<app>-windows` artifacts.

Rule: `check` green on GitHub and the local Windows checks green before any merge.
