# CryptoView — design (approuvé le 2026-12-09)

## Intention
Une application de bureau sur la crypto, sur le modèle de GamingView : actus, cours, points forts de chaque crypto, analyses de marché publiées par des pros. Lecture neutre, sources visibles, rien d'inventé, pas de conseil en investissement.

## Approches
- **Copie adaptée de GamingView (retenue)** : garde la fenêtre VoidGlow, le cache local, le regroupement des sujets, la traduction FR/EN.
- Page web / artefact : perd la fenêtre et le cache local, pas le modèle voulu.
- Réécriture de zéro : refait ce qui marche déjà.

## Design
- Tauri 2 + React 19 + Vite, identique à GamingView. Nom « CryptoView », identifiant `be.cryptoview.desktop`.
- Onglets : Journal (bureaux Marchés, Bitcoin, Ethereum & altcoins, Régulation), Cours, Fiches, Pros ; menu Plus : Suivis, Glossaire, Charte, Réglages.
- Cours : top 50 CoinGecko en EUR (24 h, 7 j, capitalisation, sparkline 7 j). Détail : courbe 30 j / 1 an. Cache 2 min côté Rust.
- Fiches : données CoinGecko `/coins/{id}` uniquement (description, catégories, algorithme, offre, ATH, lancement).
- Pros : flux d'analyses de marché (kind `analyse`), indice Fear & Greed (alternative.me) en tête. Extrait de la source, lien vers l'original.
- Rust : commandes existantes (flux, cache, traduction) + `read_market`, `read_coin`, `read_chart`, `read_fear_greed`, toutes vers une liste d'hôtes autorisés.
- Retirés : indices de prix des composants, acteurs gaming.

## Hors périmètre
Portefeuille, connexion exchange, alertes, prévisions de prix.
