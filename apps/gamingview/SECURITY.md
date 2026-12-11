# Security Policy — GamingView

## Scope (EN)

**GamingView** is a **local Windows** desktop app (Rust + Tauri 2 + WebView2).  
There is **no** Mr-Aurevo-X backend, **no** account, and **no** telemetry.

Settings, cache and translations stay on this computer (see `PRIVACY.md`). They are **not** sent to Mr-Aurevo-X.

Outbound network (when it happens):
- Public RSS / Atom feeds listed in `src/lib/feeds.ts`
- Translation of a foreign-language title or excerpt (`api.mymemory.translated.net`)
- Price index and history (`raw.githubusercontent.com`, `pricedrift.com.au`)
- Version check: reads `latest.json` from https://github.com/Mr-Aurevo-X/GamingView-Releases (can be turned off in Settings). Nothing is downloaded or installed by the app
- Article pages you open by clicking

Official builds: only the Releases of **https://github.com/Mr-Aurevo-X/GamingView-Releases**. The source repository is private.  
Forks / modified copies are **not** covered by this policy.

## Périmètre (FR)

App **locale** Windows. Pas de serveur Mr-Aurevo-X, pas de compte, pas de télémétrie.  
Réglages, cache et traductions restent sur l’ordinateur — **pas** envoyés à l’éditeur.

Sorties réseau possibles :
- flux RSS / Atom publics listés dans `src/lib/feeds.ts`
- traduction d’un titre ou d’un extrait en langue étrangère (`api.mymemory.translated.net`)
- indices et historique de prix (`raw.githubusercontent.com`, `pricedrift.com.au`)
- vérif. de version : lecture de `latest.json` sur GamingView-Releases (désactivable dans Réglages), **rien** ne se télécharge tout seul
- pages d’articles **au clic**

Builds officielles uniquement : Releases de GamingView-Releases. Le code source est privé. Les forks modifiés ne sont **pas** couverts.

## Threat model

**In scope:** issues in **this** repository’s code that could lead to unexpected network egress, script injection from feed content, path traversal, or reading local data **beyond** the intended feed, translation and price calls.

**Out of scope:** malware already on the machine, fake builds from third parties, Windows / SmartScreen on unsigned binaries, outages or content of third-party feeds, misuse of features you explicitly start.

**Dans le périmètre :** failles de **ce** dépôt (sortie réseau inattendue, injection de script depuis un flux, traversal, fuite locale hors usage prévu).  
**Hors périmètre :** malware déjà présent, faux builds ailleurs, SmartScreen (binaire non signé), pannes ou contenu des flux tiers, actions que tu lances volontairement.

## Reporting / Signalement

Prefer a **private GitHub Security Advisory** on the source repository:  
https://github.com/Mr-Aurevo-X/ViewKit/security/advisories/new

Do **not** open a public issue or pull request with exploit details.  
This repo is a **read-only** distribution (`CONTRIBUTING.md`) — a private advisory is the **only** accepted security channel.

Préférez une **advisory privée** GitHub. Ne publiez pas de détails d’exploit en issue / PR.  
Dépôt en **lecture seule** : l’advisory privée est le **seul** canal sécurité accepté.

## Hardening (high level)

- Strict Content Security Policy in `src-tauri/tauri.conf.json`: the window loads only its own files
- Feed URLs must be public HTTPS hosts (no localhost, private address or credentials); translation and price hosts are allowlisted in `src-tauri/src/lib.rs`
- Feed text is shown as text, never injected as HTML
- Version check only reads `latest.json` from GitHub hosts (allowlisted, HTTPS, 64 KB max); no in-app download or install of updates
