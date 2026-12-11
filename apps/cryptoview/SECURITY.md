# Security Policy — CryptoView

## Scope (EN)

**CryptoView** is a **local Windows** desktop app (Rust + Tauri 2 + WebView2).  
There is **no** Mr-Aurevo-X backend, **no** account, **no** wallet, **no** exchange login and **no** telemetry.

Follows, favourites, settings and caches stay on this computer (see `PRIVACY.md`). They are **not** sent to Mr-Aurevo-X.

Outbound network (when it happens):
- Public RSS / Atom feeds listed in Settings › Sources, including feeds the user adds (HTTPS, public hosts only)
- Market data: `api.coingecko.com`, coin logos from `coin-images.coingecko.com`, Fear & Greed index from `api.alternative.me`
- Translation of a foreign-language title or excerpt (`api.mymemory.translated.net`)
- Version check: reads the latest release of https://github.com/Mr-Aurevo-X/CryptoView-Releases on `api.github.com` (can be turned off in Settings). Nothing is downloaded or installed by the app
- Article and release pages the user opens by clicking

Official builds: only the Releases of **https://github.com/Mr-Aurevo-X/CryptoView-Releases**.  
Forks / modified copies are **not** covered by this policy.

## Périmètre (FR)

App **locale** Windows. Pas de serveur Mr-Aurevo-X, pas de compte, pas de portefeuille, pas de télémétrie.  
Suivis, favoris, réglages et caches restent sur l'ordinateur — **pas** envoyés à l'éditeur.

Sorties réseau possibles :
- flux RSS / Atom publics de Réglages › Sources (dont ceux ajoutés par l'utilisateur : HTTPS, hôtes publics uniquement)
- données de marché (`api.coingecko.com`, logos `coin-images.coingecko.com`, indice Fear & Greed `api.alternative.me`)
- traduction d'un titre ou d'un extrait en langue étrangère (`api.mymemory.translated.net`)
- vérif. de version sur CryptoView-Releases via `api.github.com` (désactivable dans Réglages), **rien** ne se télécharge tout seul
- pages d'articles et de release **au clic**

Builds officielles uniquement : Releases de CryptoView-Releases. Les forks modifiés ne sont **pas** couverts.

## Threat model

**In scope:** issues in **this** repository's code that could lead to unexpected network egress, script injection from feed content, requests to local or private addresses, path traversal, or reading local data **beyond** the intended feed, market, translation and version calls.

**Out of scope:** malware already on the machine, fake builds from third parties, Windows / SmartScreen on unsigned binaries, outages or content of third-party feeds and APIs, market data accuracy, misuse of features the user explicitly starts.

**Dans le périmètre :** failles de **ce** dépôt (sortie réseau inattendue, injection de script depuis un flux, requête vers une adresse locale ou privée, traversal, fuite locale hors usage prévu).  
**Hors périmètre :** malware déjà présent, faux builds ailleurs, SmartScreen (binaire non signé), pannes ou contenu des flux et API tiers, exactitude des cours, actions que tu lances volontairement.

## Reporting / Signalement

Prefer a **private GitHub Security Advisory** on the source repository:  
https://github.com/Mr-Aurevo-X/ViewKit/security/advisories/new

Do **not** open a public issue or pull request with exploit details.  
Préférez une **advisory privée** GitHub. Ne publiez pas de détails d'exploit en issue / PR.

## Hardening (high level)

- Strict Content Security Policy in `src-tauri/tauri.conf.json`: the window loads only its own files; network calls go through Rust
- Feed URLs must be public HTTPS hosts (no localhost, private address or credentials); market, translation and GitHub hosts are allowlisted in `src-tauri/src/lib.rs`
- Feed text is shown as text, never injected as HTML
- External links open in the default browser, HTTPS only, never inside the app window; the release link shown by the version check must point to `Mr-Aurevo-X/CryptoView-Releases`
- No in-app download or install of updates

## Dependencies

Review Dependabot / dependency alerts when enabled on this repository.
