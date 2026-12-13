# Portage Linux de CryptoView, GamingView et PluriView

Branche `port/linux`. Le but est que les trois apps tournent sous Linux, distribuées
**uniquement en Flatpak**, sans rien casser sous Windows (NSIS) ni Android.
Le code est commun : une seule base, avec un choix par plateforme à la compilation
(`cfg(target_os)`) et à l'exécution (user-agent de la WebView). Il n'y a pas de fork.

## Ce qui est commun aux trois apps

| Où | Quoi |
| --- | --- |
| `crates/viewkit-platform` (Rust, sans dépendance Tauri) | Plateforme compilée (`CURRENT_OS`), canal de mise à jour, dossier du réglage partagé `Mr-Aurevo-X/user-settings.json`, lecture et écriture atomique de ce réglage, choix du dossier de cache. Testé par des tests unitaires qui simulent les variables d'environnement Windows, Linux, Flatpak et Android. |
| `packages/core/src/platform.ts` | `detectPlatform` (WebView2, WebKitGTK, Android, WKWebView), `updateChannelFor`, `canCheckReleases`, `checksUpdatesByDefault`, `releasesRepo`. |
| `packaging/build-flatpak.sh` | Build Flatpak local d'une app (`cryptoview`, `gamingview` ou `pluriview`). |

Chaque backend (`apps/*/src-tauri`) dépend de `viewkit-platform` par un chemin relatif.
Le gros du code réseau (garde-fous SSRF, lecture plafonnée, traduction) reste dans
chaque `lib.rs`. Il n'est pas lié à une plateforme, et le déplacer ne faisait pas
partie du portage.

## Inventaire des dépendances Windows et équivalents Linux

| # | Dépendance Windows | Où | Équivalent Linux retenu |
| --- | --- | --- | --- |
| 1 | `bundle.targets: "nsis"` (installateur NSIS) | `apps/*/src-tauri/tauri.conf.json` | Inchangé pour Windows. Linux : Flatpak, construit hors de `tauri bundle` (`cargo build --release --features tauri/custom-protocol` dans le SDK GNOME). Aucun AppImage, deb ni rpm. |
| 2 | `#![windows_subsystem = "windows"]` | `apps/*/src-tauri/src/main.rs` | Déjà sous `cfg_attr(not(debug_assertions), …)`. L'attribut est sans effet hors Windows, donc rien à changer. |
| 3 | `%LOCALAPPDATA%\Mr-Aurevo-X\user-settings.json` (réglage partagé) | `apps/cryptoview/src-tauri/src/lib.rs` | `viewkit_platform::suite_settings_path`. Windows : `%LOCALAPPDATA%` (inchangé). Linux : `$XDG_CONFIG_HOME/Mr-Aurevo-X/`, sinon `~/.config/Mr-Aurevo-X/` (valeur relative ignorée, selon la spécification XDG). Dans Flatpak : `HOST_XDG_CONFIG_HOME`, sinon `~/.config`, le dossier rendu accessible par `--filesystem=xdg-config/Mr-Aurevo-X:create`. Android : dossier privé de l'app (inchangé). C'est le même fichier que Linux Command et les hubs. |
| 4 | Caches (flux, traductions, cours, prix) dans `app_data_dir` (`%APPDATA%\<id>`) | `apps/*/src-tauri/src/lib.rs` | `viewkit_platform::cache_root`. Linux : `$XDG_CACHE_HOME/<id>` (`app_cache_dir`). Windows et Android : `app_data_dir`, comme avant. Les données de la WebView (localStorage des réglages et des suivis) restent dans `$XDG_DATA_HOME/<id>`, qui est le dossier par défaut de Tauri et WebKitGTK. Dans Flatpak, ces trois dossiers sont dans `~/.var/app/<app-id>/`. |
| 5 | Vérification de version contre `<App>-Releases` (installateurs Windows) : API GitHub pour CryptoView, `latest.json` pour GamingView et PluriView | `lib.rs`, `src/lib/updates.ts`, `update-settings.tsx` | Sous Linux, le dépôt lu est **`<App>-Linux-Releases`** (`cfg(target_os = "linux")` côté Rust, `releasesRepo` côté TS). Mêmes hôtes (github.com, api.github.com), même requête en lecture seule hors du fil d'interface, même délai maximal (8 s). La vérification est **opt-in** : désactivée par défaut sous Linux (`update_check_default`, `checksUpdatesByDefault`), elle part sur clic ou une fois activée. Le bouton ouvre la page de la release ; l'aide indique « flatpak update » ou la logithèque. Rien n'est téléchargé ni installé, et aucun `.exe` n'est jamais proposé. Une réponse 404 (dépôt encore privé ou vide) donne un message clair et non bloquant. |
| 6 | Téléchargement d'installateur (`*-setup.exe`) | `scripts/release-manifest.mjs`, `publish-release.mjs` | Scripts réservés à Windows, laissés tels quels. Sous Linux, la MAJ passe par Flatpak. Aucun script de publication Linux n'a été ajouté (voir « Reste à faire »). |
| 7 | `scripts/build-installer.mjs` (`shell: process.platform === "win32"`, `--remap-path-prefix`) | les trois apps | Déjà portable. Non utilisé pour Linux : le Flatpak construit dans `/run/build/<app>` ne contient aucun chemin personnel. |
| 8 | `scripts/build-android.mjs` : `ANDROID_HOME ?? %LOCALAPPDATA%\Android\Sdk` | PluriView | Déjà avec repli `homedir()`. Sous Linux, il faut définir `ANDROID_HOME` (`~/Android/Sdk`). Non modifié. |
| 9 | `scripts/scan-build-paths.mjs` (cherche `gamingview.exe`) | GamingView | Outil de vérification Windows et APK, non modifié. |
| 10 | `LANCER.bat` | les trois apps | Ajout de `LANCER.sh` (même rôle : `npm install` au besoin, puis `npm run desktop`). |
| 11 | WebView2 (moteur Windows) | Tauri | WebKitGTK 4.1 (`webkit2gtk-4.1`). Il est fourni par le runtime GNOME 49 dans le Flatpak et par le système en dev. La CSP et les fonctions utilisées marchent à l'identique (vérifié écran par écran). |
| 12 | Barre de titre maison (`decorations: false`, `transparent`, `shadow`) | `tauri.conf.json`, `title-bar.tsx` | Gardée. Sous Linux, réduire, agrandir, fermer et déplacer fonctionnent (vérifié). `shadow` n'a pas d'effet sous Linux, les coins arrondis CSS restent. |
| 13 | Détection de plateforme par `/Android/` dans le user-agent | `desktop.ts`, `platform.ts` | Remplacée par `detectPlatform` de `@viewkit/core`, qui distingue Windows, Linux et Android. Android est testé avant Linux, car son user-agent contient « Linux ». |
| 14 | CI Windows (`windows.yml`, `workflow_dispatch`) | `.github/workflows` | Inchangée et **non déclenchée**. Ajout de `ci-linux.yml` (Ubuntu) : `npm run check`, `cargo test` du module commun et des trois backends, `desktop-file-validate` et `appstreamcli validate`. |
| 15 | Registre, PowerShell, services Windows, WinAPI directe | — | Aucun usage trouvé dans le code des apps. |

## Flatpak

- App-ids (validés) : `org.mraurevox.CryptoView`, `org.mraurevox.GamingView`,
  `org.mraurevox.PluriView`. L'identifiant Tauri `be.*.desktop` ne change pas
  (dossiers de données Windows et Android inchangés). Sous Linux, l'`app_id`
  Wayland est le nom du binaire, d'où `StartupWMClass=<app>` dans le `.desktop`.
- Fichiers : `apps/<app>/packaging/flatpak/<app-id>.{yml,desktop,metainfo.xml}`,
  icônes 128 et 256 px (plus 512 px, ou SVG pour PluriView), licences.
- Runtime `org.gnome.Platform//49` (WebKitGTK, GTK 3), SDK avec les extensions
  `rust-stable` et `node22` (branche 25.08).
- Permissions (verrouillées par `packages/core/tests/linux-packaging.test.ts`) :
  - `--share=ipc`, `--socket=wayland`, `--socket=fallback-x11`, `--device=dri` : fenêtre et rendu GPU de WebKitGTK ;
  - `--share=network` : ce sont des lecteurs de flux (RSS, CoinGecko, alternative.me, Pricify, Yahoo Finance, BCE, MyMemory), plus la vérification de version opt-in ;
  - `--filesystem=xdg-config/Mr-Aurevo-X:create` : uniquement le réglage partagé de la suite.
  - Rien d'autre : ni home, ni bus de session, ni `org.freedesktop.Flatpak`. Les liens s'ouvrent par le portail OpenURI.
- Build local : `packaging/build-flatpak.sh <app> [--install]`. Le build a accès au
  réseau (`npm ci` et `cargo` avec des versions figées par les fichiers de verrou),
  comme les manifests des hubs Linux. Pour Flathub, il faudrait des sources hors
  ligne (`flatpak-node-generator`, `flatpak-cargo-generator`) ; ce n'est pas fait,
  aucune publication n'étant prévue.

## Écarts de parité

| Écart | Raison |
| --- | --- |
| Vérification de version désactivée par défaut sous Linux, activée par défaut sous Windows | Décision produit : Flatpak est le canal de mise à jour, la vérification n'est qu'un plus (opt-in). |
| La vérification Linux échoue tant que `<App>-Linux-Releases` est privé ou vide | GitHub répond 404. Les apps affichent « Aucune release Linux publique pour l'instant » (CryptoView) ou « Aucune version n'est encore publiée en ligne » (GamingView, PluriView), sans bloquer. |
| CryptoView suit le réglage partagé `checkGithubUpdates` | Si un autre outil Mr-Aurevo-X (Linux Command, hubs) a déjà écrit `"checkGithubUpdates": true` dans `~/.config/Mr-Aurevo-X/user-settings.json`, CryptoView le traite comme activé : c'est le même réglage partagé. C'est le cas sur la machine de test, où Linux Command écrit ce champ à `true` par défaut. À confirmer : garder le réglage partagé, ou une clé propre à ViewKit sous Linux. |
| Pas de mise à jour automatique dans l'app | Comme sous Windows : rien ne s'installe tout seul, Flatpak s'en charge. |
| `shadow` de fenêtre sans effet sous Linux | Limite de Tauri et GTK. Le liseré et les coins arrondis CSS restent. |

## État Windows et Android

- Le code Windows et Android est inchangé, sauf deux points :
  - les chemins viennent de `viewkit-platform` : mêmes valeurs qu'avant sous Windows (`%LOCALAPPDATA%`, `app_data_dir`) et sous Android (dossier privé) ;
  - le champ `channel` est ajouté aux réponses de `check_update` ; le frontend l'ignore hors Linux.
- La détection Android du frontend passe par `detectPlatform` : même règle (`/\bAndroid\b/`).
- Vérifié sans runner Windows (la CI Windows n'a pas été lancée, faute de crédit) :
  - tests TS des 3 apps et du cœur (`npm run check`) ;
  - `cargo test` des 3 backends et du module commun, sous Linux ;
  - `cargo clippy --target x86_64-pc-windows-msvc -D warnings` du module commun ;
  - relecture de chaque `cfg(target_os)` : constantes `RELEASES_REPO` et `UPDATE_URL`, dont la branche `not(linux)` garde la valeur d'origine, testée par `releases_repo_matches_the_platform` et `update_manifest_matches_the_platform`.
- **Non vérifié** : `cargo check --target x86_64-pc-windows-msvc` des apps complètes.
  `ring` a besoin des en-têtes du SDK Windows, absents de cette machine. Il faut le
  lancer sur une machine Windows (`npm run verify` de GamingView ou `cargo test`)
  avant de fusionner.

## Reste à faire (hors de cette branche)

1. Publier les Flatpak dans `<App>-Linux-Releases`, avec un `latest.json` contenant la clé
   `linux-x86_64` qui pointe vers la release. Rendre ces dépôts publics est une décision du propriétaire.
2. Sources hors ligne, si l'on vise Flathub.
3. Lancer une fois `cargo test` et `npm run verify` sur Windows avant la fusion.
