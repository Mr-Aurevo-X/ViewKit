# Privacy Policy — CryptoView

Publisher: Mr-Aurevo-X · Product: CryptoView  
Copyright (C) 2026 Mr-Aurevo-X

## 1. Publisher collection: none

Mr-Aurevo-X does **not** collect personal data. There is **no** analytics tracker, **no** crash-reporting telemetry, **no** user account and **no** Mr-Aurevo-X server: CryptoView has no backend of its own.

Because the publisher does not gather, store or receive personal data, GDPR rights that assume a publisher-side file (access or erasure on our servers) do not apply. You can delete everything the app keeps on your computer at any time (section 5).

## 2. What stays on this computer

| Data | Where (Windows) |
|------|-----------------|
| Settings, follows, favourites, read stories, theme | WebView `localStorage`, in `%LOCALAPPDATA%\be.cryptoview.desktop\EBWebView\` |
| Feed cache (`wire-cache.json`), translation cache (`translations.json`), market caches (`markets.json`, `global.json`, `coin-*.json`, `chart-*.json`, `fear-greed.json`) | `%APPDATA%\be.cryptoview.desktop\` |
| Release notice setting, shared with the other Mr-Aurevo-X apps | `%LOCALAPPDATA%\Mr-Aurevo-X\user-settings.json` |

On Linux (Flatpak `org.mraurevox.CryptoView`), the same data lives in the app's sandbox: settings in `~/.var/app/org.mraurevox.CryptoView/data/be.cryptoview.desktop/`, caches in `~/.var/app/org.mraurevox.CryptoView/cache/be.cryptoview.desktop/`; the shared release notice setting in `~/.config/Mr-Aurevo-X/user-settings.json`. Outside Flatpak (development build), the XDG folders are used: `~/.local/share/be.cryptoview.desktop/`, `~/.cache/be.cryptoview.desktop/` and `~/.config/Mr-Aurevo-X/`.

Nothing in this list is sent anywhere.

## 3. Network requests (not publisher telemetry)

CryptoView is a reader: it needs the network. Every request goes straight from your computer to the site named below, over HTTPS.

**What each request sends:** your **IP address** (seen by every site you contact), the address of the file requested, and a user agent naming the app and its version. No cookie, account, identifier or reading history is added. Each site handles that technical data under its own privacy policy.

| Request | When / why | Sent to |
|---------|------------|---------|
| Public RSS / Atom feeds | Read the headlines of the Journal and Pros tabs | The 34 hosts listed in section 4, minus the sources you switch off |
| Feeds you add yourself | Same, for a feed you typed in Settings (https only, public addresses only, at most 20) | The host you chose |
| Prices, coin pages, charts | When the Markets tab or a coin page needs fresh data | `api.coingecko.com` |
| Coin logos | Images shown in the lists and coin pages | `coin-images.coingecko.com`, `assets.coingecko.com` |
| Fear & Greed index | Markets tab | `api.alternative.me` |
| Translation | A headline or excerpt in another language: **that text leaves this PC** | `api.mymemory.translated.net` |
| Release notice | Reads the latest release of the public `Mr-Aurevo-X/CryptoView-Releases` repository. Nothing is downloaded. Can be turned off in Settings On Linux it reads `Mr-Aurevo-X/CryptoView-Linux-Releases` instead, only once you turn it on or press the check button (off by default); Flatpak installs the updates. | `api.github.com` |
| Article and release links | Opened in your browser only when **you** click | That site, under its own privacy policy |

Translated, the operator of MyMemory, may keep the text sent for translation under its own terms: do not translate anything private. Translation is limited by MyMemory to a few thousand characters a day per IP address.

A feed may redirect to another address of its publisher; the app follows the redirect only to a public HTTPS host.

## 4. Feed hosts

`ark-invest.com`, `bitcoin.fr`, `bitcoinist.com`, `bitcoinmagazine.com`, `bitcoinops.org`, `blog.coinshares.com`, `blog.ethereum.org`, `coinacademy.fr`, `coinmetrics.substack.com`, `cointelegraph.com`, `cryptoast.fr`, `cryptohayes.medium.com`, `cryptopotato.com`, `cryptoslate.com`, `davidgerard.co.uk`, `decrypt.co`, `ecoinometrics.substack.com`, `journalducoin.com`, `protos.com`, `thedefiant.io`, `u.today`, `unchainedcrypto.com`, `www.amf-france.org`, `www.bis.org`, `www.btc-echo.de`, `www.citationneeded.news`, `www.coindesk.com`, `www.cointribune.com`, `www.dlnews.com`, `www.esma.europa.eu`, `www.lynalden.com`, `www.newsbtc.com`, `www.sec.gov`, `www.theblock.co`.

## 5. How to delete everything

1. Close CryptoView.
2. Uninstall it from Windows Settings › Apps (the uninstaller can also delete the app data).
3. Delete the folders `%APPDATA%\be.cryptoview.desktop\` and `%LOCALAPPDATA%\be.cryptoview.desktop\` if they are still there.
4. Delete `%LOCALAPPDATA%\Mr-Aurevo-X\user-settings.json` too if no other Mr-Aurevo-X app uses it.

On Linux (Flatpak): close CryptoView, run `flatpak uninstall --delete-data org.mraurevox.CryptoView`, then delete `~/.config/Mr-Aurevo-X/user-settings.json` if no other Mr-Aurevo-X app uses it.

Nothing else is kept, on this computer or elsewhere by Mr-Aurevo-X.

## 6. Contact

Questions: open an issue on https://github.com/Mr-Aurevo-X/ViewKit/issues. Security issues: see `SECURITY.md`.
