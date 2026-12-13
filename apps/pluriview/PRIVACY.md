# Privacy Policy — PluriView

Publisher: Mr-Aurevo-X · Product: PluriView  
Copyright (C) 2026 Mr-Aurevo-X

## 1. Publisher collection: none

Mr-Aurevo-X does **not** collect personal data. There is **no** analytics tracker, **no** crash-reporting telemetry, **no** user account and **no** Mr-Aurevo-X server: PluriView has no backend of its own.

Because the publisher does not gather, store or receive personal data, GDPR rights that assume a publisher-side file (access or erasure on our servers) do not apply. You can delete everything the app keeps on your computer at any time (section 5).

## 2. What stays on this computer

| Data | Where (Windows) |
|------|-----------------|
| Settings (including switched-off sources and added feeds), followed stories, read stories, theme | WebView `localStorage`, in `%LOCALAPPDATA%\be.pluriview.desktop\EBWebView\` |
| Feed cache (`wire-cache.json`), translation cache (`translations.json`) | `%APPDATA%\be.pluriview.desktop\` |

On Linux (Flatpak `org.mraurevox.PluriView`), the same data lives in the app's sandbox: settings in `~/.var/app/org.mraurevox.PluriView/data/be.pluriview.desktop/`, caches in `~/.var/app/org.mraurevox.PluriView/cache/be.pluriview.desktop/`. Outside Flatpak (development build), the XDG folders are used: `~/.local/share/be.pluriview.desktop/`, `~/.cache/be.pluriview.desktop/`.

Nothing in this list is sent anywhere.

## 3. Network requests (not publisher telemetry)

PluriView is a reader: it needs the network. Every request goes straight from your computer to the site named below, over HTTPS.

**What each request sends:** your **IP address** (seen by every site you contact), the address of the file requested, and a user agent naming the app and its version. No cookie, account, identifier or reading history is added. Each site handles that technical data under its own privacy policy.

| Request | When / why | Sent to |
|---------|------------|---------|
| Public RSS / Atom feeds | Read the headlines of the news tabs | The 35 hosts listed in section 4, minus the sources you switch off |
| Feeds you add yourself | Same, for a feed you typed in Settings (https only, public addresses only, at most 30) | The host you chose |
| Market quotes | Markets tab, every two minutes while it is open (fixed addresses in `src-tauri/src/lib.rs`) | `query1.finance.yahoo.com`, `data-api.ecb.europa.eu` |
| Translation | Only when **you** press Translate on a story: **that headline and excerpt leave this PC** | `api.mymemory.translated.net` |
| Update check | Reads `latest.json` of the public `Mr-Aurevo-X/PluriView-Releases` repository at startup, then at the interval chosen in Settings (default 24 h). Nothing is downloaded. Can be turned off in Settings On Linux it reads `Mr-Aurevo-X/PluriView-Linux-Releases` instead, only once you turn it on or press the check button (off by default); Flatpak installs the updates. | `github.com`, then the GitHub release file hosts (`release-assets.githubusercontent.com`, `objects.githubusercontent.com`) |
| Article and release links | Opened in your browser only when **you** click | That site, under its own privacy policy |

Translated, the operator of MyMemory, may keep the text sent for translation under its own terms: do not translate anything private. Translation is limited by MyMemory to a few thousand characters a day per IP address.

A feed may redirect to another address of its publisher; the app follows the redirect only to a public HTTPS host.

## 4. Feed hosts

The 43 feeds, with their full addresses, are listed in `docs/sources.md`. They use these hosts:

`ec.europa.eu`, `feeds.bbci.co.uk`, `lcp.fr`, `rss.dw.com`, `rss.rtbf.be`, `www.20minutes.fr`, `www.7sur7.be`, `www.aljazeera.com`, `www.bruzz.be`, `www.consilium.europa.eu`, `www.dhnet.be`, `www.ecb.europa.eu`, `www.euractiv.com`, `www.euractiv.fr`, `www.europarl.europa.eu`, `www.francetvinfo.fr`, `www.hln.be`, `www.humanite.fr`, `www.lalibre.be`, `www.lavenir.net`, `www.lecho.be`, `www.lefigaro.fr`, `www.lemonde.fr`, `www.levif.be`, `www.liberation.fr`, `www.luxtimes.lu`, `www.ouest-france.fr`, `www.reporter.lu`, `www.rfi.fr`, `www.rtl.lu`, `www.theguardian.com`, `www.tijd.be`, `www.touteleurope.eu`, `www.virgule.lu`, `www.wort.lu`.

## 5. How to delete everything

1. Close PluriView.
2. Uninstall it from Windows Settings › Apps (the uninstaller can also delete the app data).
3. Delete the folders `%APPDATA%\be.pluriview.desktop\` and `%LOCALAPPDATA%\be.pluriview.desktop\` if they are still there.

On Linux (Flatpak): close PluriView, run `flatpak uninstall --delete-data org.mraurevox.PluriView`.

Nothing else is kept, on this computer or elsewhere by Mr-Aurevo-X.

## 6. Contact

Questions: open an issue on https://github.com/Mr-Aurevo-X/ViewKit/issues. Security issues: see `SECURITY.md`.
