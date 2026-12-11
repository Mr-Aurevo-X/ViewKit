# CryptoView Implementation Plan

> Exécution native dans la session (l'utilisateur a dit « vas-y »).

**Goal:** Application de bureau CryptoView : actus crypto, cours, fiches, analyses de marché.
**Architecture:** Copie de GamingView (Tauri 2 + React 19 + Vite). Le lecteur de flux, le cache, la traduction et le chrome VoidGlow restent. Les indices de prix des composants sont remplacés par des commandes marché (CoinGecko, alternative.me).
**Spec:** `docs/superpowers/specs/2026-12-09-cryptoview-design.md`

## Global Constraints
- Rien d'inventé : chiffres CoinGecko / alternative.me, extraits des flux tels quels.
- Mention « pas un conseil en investissement » dans la charte et sous les cours.
- Hôtes réseau du marché en liste fermée : `api.coingecko.com`, `api.alternative.me`.
- Identifiants de coin CoinGecko validés `^[a-z0-9-]{1,64}$` côté Rust.

## Review Focus
1. CoinGecko limite le débit (HTTP 429) → garder le dernier cache, marqué « copie conservée ».
2. Valeurs nulles (offre max absente, ATH absent) → « — », jamais 0.
3. Description CoinGecko en HTML → texte brut, liens retirés.
4. Hors de la fenêtre Tauri (navigateur) → message clair, pas de plantage.
5. Prix très petits (< 0,01 €) → assez de décimales.

### Task 1: Copie et renommage
Copier GamingView sans `.git`, `node_modules`, `dist`, `src-tauri/target`, `src-tauri/gen`. Renommer GamingView → CryptoView (package, tauri.conf, Cargo, titre, clé localStorage `cryptoview.v1`, user-agent). Nouvelle icône.

### Task 2: Journal crypto
`types.ts` : `DeskId = "marches" | "bitcoin" | "altcoins" | "regulation"`, `OutletKind` + `"analyse"`. `feeds.ts`, `desks.ts`, `actors.ts`, `glossary.ts`, i18n réécrits. Les flux `kind: "analyse"` sont exclus du Journal et alimentent Pros.
Test : `tests/reader.test.ts` adapté (classification crypto).

### Task 3: Commandes marché Rust
`read_market(force) -> {fetchedAt, stale, json}` (top 50 EUR, sparkline, 24 h / 7 j, cache 120 s), `read_coin(id, force)` (cache 6 h), `read_chart(id, days ∈ {30,365})` (cache 30 min), `read_fear_greed(force)` (cache 1 h). Tests Rust : `coin_id_ok`, `market_url_ok`.
Retirer `read_prices`, `read_model_prices`, `read_price_history`.

### Task 4: Vues Cours, Fiches, Pros
`src/lib/market.ts` : `parseMarket(json) -> Coin[]`, `parseCoin(json) -> CoinSheet | null`, `parseChart(json) -> {t,v}[]`, `parseFearGreed(json) -> FearGreed[]`, `formatEur(v, ui)`, `stripHtml(s)`. Tests : `tests/market.test.ts`.
Composants : `markets-view.tsx` (tableau + détail courbe), `sheets-view.tsx` (fiche), `pros-view.tsx` (Fear & Greed + flux analyses).

### Task 5: Vérification
`npm run typecheck`, `npm run lint`, `npm test`, `cargo test`, lancement `npm run desktop` et contrôle visuel.
