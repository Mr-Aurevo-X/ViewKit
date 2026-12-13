# Privacy Policy — GamingView

Publisher: Mr-Aurevo-X · Product: GamingView  
Copyright (C) 2026 Mr-Aurevo-X

## 1. Publisher collection: none

Mr-Aurevo-X does **not** collect personal data. There is **no** analytics tracker, **no** crash-reporting telemetry, **no** user account and **no** Mr-Aurevo-X server: GamingView has no backend of its own.

Because the publisher does not gather, store or receive personal data, GDPR rights that assume a publisher-side file (access or erasure on our servers) do not apply. You can delete everything the app keeps on your computer at any time (section 5).

## 2. What stays on this computer

| Data | Where (Windows) |
|------|-----------------|
| Settings, followed actors, read stories, theme | WebView `localStorage`, in `%LOCALAPPDATA%\be.gamingview.desktop\EBWebView\` |
| Feed cache (`wire-cache.json`), translation cache (`translations.json`), price caches (`prices-cache.json`, `model-prices-v2.json`, `price-history.json`) | `%APPDATA%\be.gamingview.desktop\` |

On Linux (Flatpak `org.mraurevox.GamingView`), the same data lives in the app's sandbox: settings in `~/.var/app/org.mraurevox.GamingView/data/be.gamingview.desktop/`, caches in `~/.var/app/org.mraurevox.GamingView/cache/be.gamingview.desktop/`. Outside Flatpak (development build), the XDG folders are used: `~/.local/share/be.gamingview.desktop/`, `~/.cache/be.gamingview.desktop/`.

Nothing in this list is sent anywhere.

## 3. Network requests (not publisher telemetry)

GamingView is a reader: it needs the network. Every request goes straight from your computer to the site named below, over HTTPS.

**What each request sends:** your **IP address** (seen by every site you contact), the address of the file requested, and a user agent naming the app and its version. No cookie, account, identifier or reading history is added. Each site handles that technical data under its own privacy policy.

| Request | When / why | Sent to |
|---------|------------|---------|
| Public RSS / Atom feeds | Read the headlines of the news tabs | The 57 hosts listed in section 4, minus the sources you switch off |
| Feeds you add yourself | Same, for a feed you typed in Settings (https only, public addresses only, at most 30) | The host you chose |
| Price index | Prices tab: public CSV files of the `pricify-ai/pc-hardware-prices` repository (CC BY 4.0) | `raw.githubusercontent.com` |
| Price history | Prices tab, older series | `pricedrift.com.au` |
| Translation | A headline or excerpt in another language: **that text leaves this PC** | `api.mymemory.translated.net` |
| Version check | Reads `latest.json` of the public `Mr-Aurevo-X/GamingView-Releases` repository at startup, then every 6, 12 or 24 hours. Nothing is downloaded. Can be turned off in Settings On Linux it reads `Mr-Aurevo-X/GamingView-Linux-Releases` instead, only once you turn it on or press the check button (off by default); Flatpak installs the updates. | `github.com`, then the GitHub release file hosts (`release-assets.githubusercontent.com`, `objects.githubusercontent.com`) |
| Article and release links | Opened in your browser only when **you** click | That site, under its own privacy policy |

Translated, the operator of MyMemory, may keep the text sent for translation under its own terms: do not translate anything private. Translation is limited by MyMemory to a few thousand characters a day per IP address.

A feed may redirect to another address of its publisher; the app follows the redirect only to a public HTTPS host.

## 4. Feed hosts

`about.fb.com`, `aws.amazon.com`, `blog.cloudflare.com`, `blog.google`, `blog.playstation.com`, `blogs.nvidia.com`, `deepmind.google`, `developer.nvidia.com`, `feeds.arstechnica.com`, `feeds.feedburner.com`, `github.blog`, `huggingface.co`, `ir.amd.com`, `linuxfr.org`, `newsroom.arm.com`, `next.ink`, `nvidianews.nvidia.com`, `openai.com`, `security.googleblog.com`, `www.01net.com`, `www.apple.com`, `www.bleepingcomputer.com`, `www.canardpc.com`, `www.cdprojekt.com`, `www.clubic.com`, `www.computerbase.de`, `www.eurogamer.net`, `www.factornews.com`, `www.frandroid.com`, `www.gameblog.fr`, `www.gamedeveloper.com`, `www.gamesindustry.biz`, `www.gamesradar.com`, `www.gematsu.com`, `www.guru3d.com`, `www.heise.de`, `www.jeuxvideo.com`, `www.journaldugeek.com`, `www.lemonde.fr`, `www.lesnumeriques.com`, `www.minimachines.net`, `www.nintendolife.com`, `www.numerama.com`, `www.pcgamer.com`, `www.polygon.com`, `www.pushsquare.com`, `www.rockpapershotgun.com`, `www.semiaccurate.com`, `www.servethehome.com`, `www.silicon.fr`, `www.technologyreview.com`, `www.techpowerup.com`, `www.theregister.com`, `www.theverge.com`, `www.tomshardware.com`, `www.videogameschronicle.com`, `www.zdnet.fr`.

## 5. How to delete everything

1. Close GamingView.
2. Uninstall it from Windows Settings › Apps (the uninstaller can also delete the app data).
3. Delete the folders `%APPDATA%\be.gamingview.desktop\` and `%LOCALAPPDATA%\be.gamingview.desktop\` if they are still there.

On Linux (Flatpak): close GamingView, run `flatpak uninstall --delete-data org.mraurevox.GamingView`.

Nothing else is kept, on this computer or elsewhere by Mr-Aurevo-X.

## 6. Contact

Questions: open an issue on https://github.com/Mr-Aurevo-X/ViewKit/issues. Security issues: see `SECURITY.md`.
