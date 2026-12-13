# ViewKit

PluriView [![PluriView version](https://img.shields.io/github/v/release/Mr-Aurevo-X/PluriView-Releases?style=flat-square&label=&color=e53935)](https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/latest) · CryptoView [![CryptoView version](https://img.shields.io/github/v/release/Mr-Aurevo-X/CryptoView-Releases?style=flat-square&label=&color=e53935)](https://github.com/Mr-Aurevo-X/CryptoView-Releases/releases/latest) · GamingView [![GamingView version](https://img.shields.io/github/v/release/Mr-Aurevo-X/GamingView-Releases?style=flat-square&label=&color=e53935)](https://github.com/Mr-Aurevo-X/GamingView-Releases/releases/latest)
[![License: GPL-3.0-or-later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue?style=flat-square)](LICENSE)
[![Platform: Windows 10/11 x64](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-555?style=flat-square)](#download)

Source code of the Mr-Aurevo-X "View" apps: **PluriView**, **CryptoView** and **GamingView**. Three local Windows news readers with the same approach: a neutral read, visible sources, nothing that does not come from them. They read public feeds, group articles about the same story, and show whether a story was cross-checked by at least two distinct outlets. They do not write, summarise or rank the news, and they give no investment advice.

![PluriView](https://raw.githubusercontent.com/Mr-Aurevo-X/PluriView-Releases/main/docs/screenshots/ui.png)

## Features

### PluriView

A local news reader for Belgium, France, Luxembourg, the European Union and the rest of the world.

- **Journal**: a front page that mixes everything, then five desks: Belgium, France, Luxembourg, Europe (EU institutions and legislation only) and World. A story published by two distinct domains within 72 hours is marked *cross-checked*; otherwise it carries a *single source* badge.
- **Markets**: quotes from free sources that need no key: stock indices (BEL 20, AEX, CAC 40, DAX, Euro Stoxx 50, S&P 500), gold and Brent (Yahoo Finance), EUR/USD, EUR/GBP and EUR/CHF reference rates and ECB key rates (European Central Bank). No crypto: that is CryptoView's job. The Yahoo Finance quotes come from an unofficial, undocumented endpoint that Yahoo does not offer to third parties; it may change or be blocked at any time.
- **More**: Following, Glossary (politics, law, economics), Charter (method, sources and rights), Settings.

Articles stay in their original language (French, Dutch, German, Luxembourgish, English); translation only happens on request and is labelled as machine translation. Interface in French, English and Dutch. The curated sources are listed in [`apps/pluriview/docs/sources.md`](apps/pluriview/docs/sources.md).

#### Install on Linux (Flatpak)

Flatpak is the only Linux format. Download `org.mraurevox.PluriView-<version>.flatpak` from the releases of [Mr-Aurevo-X/PluriView-Linux](https://github.com/Mr-Aurevo-X/PluriView-Linux/releases/latest) (its SHA-256 is in the release notes) and install it:

```bash
flatpak install --user org.mraurevox.PluriView-<version>.flatpak
```

Or build and install it locally (Flatpak and `flatpak-builder` needed; the GNOME 51 runtime and SDK extensions are fetched from Flathub):

```bash
packaging/build-flatpak.sh pluriview --install
flatpak run org.mraurevox.PluriView
```

Update by installing the newer bundle the same way (`flatpak install --user --reinstall <file>`). Uninstall, data included: `flatpak uninstall --delete-data org.mraurevox.PluriView`.

### CryptoView

A local crypto journal: news, prices, coin pages and market analyses. No price prediction, no investment advice.

- **Journal**: grouped and cross-checked news in four desks: Markets, Bitcoin, Ethereum & altcoins, Regulation. Sponsored content, presales, buying guides and "price predictions" are filtered out.
- **Prices**: the top 100 coins by market cap, in euros (CoinGecko), as a table or as bubbles. Favourites, total market cap and BTC · ETH dominance. Refreshed every two minutes.
- **Coins**: one coin in detail: charts, key figures, description, official links, and the journal stories that mention it. Its *landmarks* and *points of caution* each apply a fixed, displayed rule to the coin's figures, with no added opinion.
- **Pros**: the Fear & Greed index (alternative.me) over 30 days, then market analyses from named authors, each with its point of view stated.
- **More**: Week, Actors, Following, Glossary, Charter, Settings (source health, up to 20 personal RSS or Atom feeds).

#### Install on Linux (Flatpak)

Flatpak is the only Linux format. Download `org.mraurevox.CryptoView-<version>.flatpak` from the releases of [Mr-Aurevo-X/CryptoView-Linux](https://github.com/Mr-Aurevo-X/CryptoView-Linux/releases/latest) (its SHA-256 is in the release notes) and install it:

```bash
flatpak install --user org.mraurevox.CryptoView-<version>.flatpak
```

Or build and install it locally (Flatpak and `flatpak-builder` needed; the GNOME 51 runtime and SDK extensions are fetched from Flathub):

```bash
packaging/build-flatpak.sh cryptoview --install
flatpak run org.mraurevox.CryptoView
```

Update by installing the newer bundle the same way (`flatpak install --user --reinstall <file>`). Uninstall, data included: `flatpak uninstall --delete-data org.mraurevox.CryptoView`.

### GamingView

A journal of games, AI, computing and the industry that makes them. Despite its name, it covers tech at large as much as video games.

- Four desks plus a front page that mixes them: **Gaming**, **AI**, **Computing** (systems, software, security, cloud, development, networks) and **Industry** (semiconductors, CPUs, GPUs, memory, peripherals, large groups).
- Actors (NVIDIA, AMD, Sony, OpenAI, TSMC, …) cross the desks. Two articles become one story when their titles are close, or when they share an actor and a product name, within 72 hours.
- **Week**, **Actors** and **Prices** (public price indices; not buying advice, and a price missing from the source is never invented).

The wire contract is described in [`apps/gamingview/schema/wire.schema.json`](apps/gamingview/schema/wire.schema.json).

#### Install on Linux (Flatpak)

Flatpak is the only Linux format. Download `org.mraurevox.GamingView-<version>.flatpak` from the releases of [Mr-Aurevo-X/GamingView-Linux](https://github.com/Mr-Aurevo-X/GamingView-Linux/releases/latest) (its SHA-256 is in the release notes) and install it:

```bash
flatpak install --user org.mraurevox.GamingView-<version>.flatpak
```

Or build and install it locally (Flatpak and `flatpak-builder` needed; the GNOME 51 runtime and SDK extensions are fetched from Flathub):

```bash
packaging/build-flatpak.sh gamingview --install
flatpak run org.mraurevox.GamingView
```

Update by installing the newer bundle the same way (`flatpak install --user --reinstall <file>`). Uninstall, data included: `flatpak uninstall --delete-data org.mraurevox.GamingView`.

### Shared behaviour

- Follows, read stories and the theme stay in the window (`localStorage`). Feeds, quotes and translations are cached in the app's local data folder. On Linux these are the XDG folders (`~/.local/share`, `~/.cache`), inside `~/.var/app/<app-id>/` for the Flatpak. Nothing is sent to a Mr-Aurevo-X server: there is none.
- While the window is open, feeds are read again every ten minutes and when the window regains focus. New stories are announced by a *Show* banner, so the list never moves while you read.
- Network access goes through the Rust side, to public HTTPS hosts only, with a closed list for market, translation and update hosts. Details in each app's `PRIVACY.md` and `SECURITY.md`.
- Update check: each app reads its latest public release and shows a banner with a link. Nothing is downloaded or installed by itself. On Linux the check is off by default and reads `<App>-Linux`; Flatpak installs the updates.
- No account, no telemetry, no written summaries, no full article text.

## Download

Official builds are only the releases of:

- [PluriView-Releases](https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/latest)
- [CryptoView-Releases](https://github.com/Mr-Aurevo-X/CryptoView-Releases/releases/latest)
- [GamingView-Releases](https://github.com/Mr-Aurevo-X/GamingView-Releases/releases/latest)

Windows 10 or 11, x64, with WebView2 (already present on an up-to-date Windows). The installers are not code-signed: SmartScreen may ask you to choose "Run anyway".

Each release note gives the SHA-256 of its installer. Check it before running the installer:

```powershell
Get-FileHash .\PluriView_2.1.0_x64-setup.exe -Algorithm SHA256
```

### Linux

Linux builds are Flatpak only (`org.mraurevox.CryptoView`, `org.mraurevox.GamingView`, `org.mraurevox.PluriView`), built locally for now:

```bash
packaging/build-flatpak.sh pluriview --install
flatpak run org.mraurevox.PluriView
```

Updates come through Flatpak. The in-app version check reads `<App>-Linux` and is off by default. Platform details, data folders and parity notes are in [`PORTING.md`](PORTING.md).

## Privacy

No account, no telemetry, no Mr-Aurevo-X server. Every request goes straight from your computer to a public feed or data provider, which sees your IP address. Each app's `PRIVACY.md` lists every host it contacts, what stays on your computer and how to delete it all:
[PluriView](apps/pluriview/PRIVACY.md) · [CryptoView](apps/cryptoview/PRIVACY.md) · [GamingView](apps/gamingview/PRIVACY.md).

## Build from source

Prerequisites, once: Node.js 22, Rust stable 1.92 or newer, the Visual Studio C++ Build Tools, and WebView2.

On Linux: Node.js 22, Rust stable 1.92 or newer, and the WebKitGTK 4.1 development packages (Arch/CachyOS: `webkit2gtk-4.1`; Debian/Ubuntu: `libwebkit2gtk-4.1-dev libgtk-3-dev libsoup-3.0-dev librsvg2-dev`).

From the repository root:

```bat
npm install
npm run check
```

`npm run check` type-checks and tests the core, then type-checks, lints and tests each app. `npm run build` builds the front end of the three apps.

For one app:

```bat
cd apps\pluriview
npm run desktop
cd src-tauri && cargo test
npm run installer
```

`LANCER.bat` (Windows) or `LANCER.sh` (Linux: WebKitGTK 4.1 development packages needed) in each app folder starts it in development mode. `npm run installer` builds the Windows NSIS installer without any build-machine path in the executable. Release steps, Android builds and CI are in [`docs/RELEASING.md`](docs/RELEASING.md).

### Adding a source

- PluriView: one entry in `apps/pluriview/src/lib/feeds.ts` and one row in `apps/pluriview/docs/sources.md`. Check first that the feed answers 200 with XML and recent items; prefer a section feed to a general front page.
- CryptoView: one entry in `apps/cryptoview/src/lib/feeds.ts` (desk `marches`, `bitcoin`, `altcoins`, `regulation`, or `analyses` for the Pros tab). `filter` keeps only articles about crypto; `maxDays` widens the window for sources that publish rarely.
- GamingView: one entry in `apps/gamingview/src/lib/feeds.ts`; an actor goes in `src/lib/actors.ts`, with a whole-word pattern (case-sensitive for short acronyms).

Readers add personal feeds in Settings instead; those stay in their local settings.

### Layout

```
ViewKit/
├─ packages/core/   @viewkit/core: shared engine (config, Void Glow theme, types, filter, format, text, cluster)
├─ apps/
│  ├─ pluriview/    PluriView  (Tauri 2 + React)
│  ├─ cryptoview/   CryptoView (Tauri 2 + React)
│  └─ gamingview/   GamingView (Tauri 2 + React)
└─ docs/            MIGRATION.md, RELEASING.md, INTERFACE.md
```

The three apps used to copy about twenty files from one another, and those copies had drifted apart. `@viewkit/core` now holds the common pure modules; each app keeps only what is its own: configuration, desks, sources and texts. The migration plan and log are in [`docs/MIGRATION.md`](docs/MIGRATION.md). The shared window chrome is described in [`docs/INTERFACE.md`](docs/INTERFACE.md).

## Security / Contributing

Issues are welcome (bugs, ideas). Pull requests are not accepted. Security issues: see SECURITY.md (private reporting). Details in [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

Copyright (C) 2026 Mr-Aurevo-X. ViewKit and the three apps are free software under the [GNU General Public License v3.0 or later](LICENSE). The software is provided as is, without warranty of any kind. See [NOTICE](NOTICE); names and logos are covered by [TRADEMARK.md](TRADEMARK.md), not by the GPL.

Versions published before the switch to the GPL (PluriView 2.0.6, CryptoView 0.3.1, GamingView 0.7.9 and earlier) were released under the PolyForm Noncommercial License 1.0.0 and remain under that license.

Each app also ships `TERMS.md`, `PRIVACY.md`, `SECURITY.md` and `THIRD_PARTY_NOTICES.md` (fonts, crates and data sources under their own licenses). Headlines, excerpts, logos and market data belong to their publishers.

---

[mr-aurevo-x.github.io](https://mr-aurevo-x.github.io)
