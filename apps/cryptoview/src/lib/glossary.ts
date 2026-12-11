// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

export type GlossaryEntry = {
  id: string;
  term: string;
  desk: string;
  definition: string;
};

export const GLOSSARY: GlossaryEntry[] = [
  { id: "blockchain", term: "Blockchain", desk: "Bases", definition: "Registre partagé où les transactions sont regroupées en blocs chaînés. Le modifier après coup demande de refaire le travail de tout le réseau." },
  { id: "wallet", term: "Portefeuille", desk: "Bases", definition: "Logiciel ou appareil qui garde les clés privées. Les cryptos restent sur la blockchain ; le portefeuille garde le droit de les dépenser." },
  { id: "seed", term: "Phrase de récupération", desk: "Bases", definition: "Suite de 12 ou 24 mots qui recrée un portefeuille. Qui la connaît possède les fonds. Personne de légitime ne la demande." },
  { id: "custody", term: "Auto-conservation", desk: "Bases", definition: "Garder soi-même ses clés, plutôt que les laisser à une plateforme. « Not your keys, not your coins »." },
  { id: "cex", term: "CEX / DEX", desk: "Bases", definition: "Plateforme centralisée (Binance, Coinbase) contre échange décentralisé, géré par des contrats (Uniswap). Les risques ne sont pas les mêmes." },
  { id: "gas", term: "Frais de gas", desk: "Bases", definition: "Frais payés au réseau pour exécuter une transaction. Ils montent quand le réseau est encombré." },
  { id: "pow", term: "Preuve de travail", desk: "Technique", definition: "Consensus de Bitcoin : des mineurs dépensent du calcul pour proposer un bloc. La sécurité vient du coût de l'énergie." },
  { id: "pos", term: "Preuve d'enjeu", desk: "Technique", definition: "Consensus d'Ethereum et d'autres : des validateurs bloquent des jetons en garantie et les perdent s'ils trichent." },
  { id: "halving", term: "Halving", desk: "Technique", definition: "Division par deux de la récompense des mineurs de Bitcoin, environ tous les quatre ans. Le prochain est attendu en 2028." },
  { id: "hashrate", term: "Hashrate", desk: "Technique", definition: "Puissance de calcul totale consacrée au minage. Elle mesure la sécurité du réseau, pas son prix." },
  { id: "l2", term: "Layer 2", desk: "Technique", definition: "Réseau construit au-dessus d'une blockchain (Lightning, Arbitrum, Base) pour des transactions plus rapides et moins chères." },
  { id: "smart", term: "Smart contract", desk: "Technique", definition: "Programme déployé sur une blockchain qui s'exécute tout seul. Un bug y est souvent irréversible." },
  { id: "marketcap", term: "Capitalisation", desk: "Marché", definition: "Prix multiplié par l'offre en circulation. Ce n'est pas l'argent qui y est entré, ni ce qu'on pourrait en retirer." },
  { id: "fdv", term: "FDV", desk: "Marché", definition: "Capitalisation si toute l'offre maximale circulait. Un grand écart avec la capitalisation annonce des déblocages à venir." },
  { id: "supply", term: "Offre en circulation", desk: "Marché", definition: "Jetons disponibles aujourd'hui. L'offre maximale est le plafond fixé par le protocole, quand il en existe un." },
  { id: "ath", term: "ATH", desk: "Marché", definition: "All-time high : plus haut historique du prix. L'écart à l'ATH ne prédit pas le prix futur." },
  { id: "volume", term: "Volume 24 h", desk: "Marché", definition: "Valeur échangée sur une journée, toutes plateformes déclarées. Une partie peut être gonflée par des échanges fictifs." },
  { id: "dominance", term: "Dominance", desk: "Marché", definition: "Part de Bitcoin (ou d'Ethereum) dans la capitalisation totale du marché crypto." },
  { id: "fng", term: "Fear & Greed", desk: "Marché", definition: "Indice de sentiment de 0 (peur extrême) à 100 (avidité extrême), calculé à partir de la volatilité, du volume, des réseaux sociaux et de la dominance." },
  { id: "etf", term: "ETF spot", desk: "Marché", definition: "Fonds coté en bourse qui détient réellement la crypto. Ses flux entrants et sortants sont publiés chaque jour." },
  { id: "funding", term: "Funding rate", desk: "Marché", definition: "Paiement périodique entre acheteurs et vendeurs de contrats perpétuels. Positif, il signale un marché orienté à la hausse et à effet de levier." },
  { id: "liquidation", term: "Liquidation", desk: "Marché", definition: "Fermeture forcée d'une position à effet de levier quand la garantie ne suffit plus. Les vagues de liquidations accélèrent les mouvements." },
  { id: "onchain", term: "On-chain", desk: "Analyse", definition: "Analyse des données publiques de la blockchain : adresses actives, mouvements des gros porteurs, coût de revient moyen." },
  { id: "mvrv", term: "MVRV", desk: "Analyse", definition: "Rapport entre la capitalisation de marché et la valeur réalisée (prix moyen d'acquisition). Haut, les porteurs sont en gros gain ; bas, en perte." },
  { id: "stablecoin", term: "Stablecoin", desk: "Bases", definition: "Jeton qui suit une monnaie, souvent le dollar. Sa solidité dépend des réserves de l'émetteur et de leur contrôle." },
  { id: "defi", term: "DeFi", desk: "Bases", definition: "Finance décentralisée : prêts, échanges et rendements gérés par des smart contracts, sans banque. Les piratages y sont fréquents." },
  { id: "mica", term: "MiCA", desk: "Régulation", definition: "Règlement européen sur les crypto-actifs, appliqué depuis fin 2024. Il impose un agrément aux plateformes et des réserves aux émetteurs de stablecoins." },
  { id: "kyc", term: "KYC", desk: "Régulation", definition: "Vérification d'identité imposée aux plateformes régulées pour lutter contre le blanchiment." },
  { id: "dyor", term: "DYOR", desk: "Bases", definition: "Do your own research. Une analyse publiée, même par un pro, est une opinion, pas une garantie." },
];
