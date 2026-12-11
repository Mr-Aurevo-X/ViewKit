/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

export type GlossaryEntry = {
  id: string;
  term: string;
  desk: string;
  definition: string;
};

export const GLOSSARY: GlossaryEntry[] = [
  { id: "gpu", term: "GPU", desk: "Industrie", definition: "Processeur graphique. Il calcule l'image dans un jeu et, de plus en plus, l'inférence des modèles d'IA." },
  { id: "cpu", term: "CPU", desk: "Industrie", definition: "Processeur généraliste. Il orchestre le système, le jeu et les tâches qui ne sont pas déléguées au GPU." },
  { id: "vram", term: "VRAM", desk: "Industrie", definition: "Mémoire propre à la carte graphique. Elle limite la taille des textures et des modèles qui tiennent sur la carte." },
  { id: "tgp", term: "TGP", desk: "Industrie", definition: "Total Graphics Power. Enveloppe de consommation annoncée pour une carte graphique, à ne pas confondre avec la consommation mesurée en jeu." },
  { id: "hbm", term: "HBM", desk: "Industrie", definition: "Mémoire empilée à haute bande passante, surtout utilisée dans les accélérateurs d'IA et certains GPU professionnels." },
  { id: "fondeur", term: "Fonderie", desk: "Industrie", definition: "Usine qui grave les puces conçues par d'autres, comme TSMC. Le concepteur et le fabricant ne sont pas toujours la même entreprise." },
  { id: "gravure", term: "Gravure", desk: "Industrie", definition: "Finesse du procédé de fabrication, souvent exprimée en nanomètres. Le nombre marketing ne suffit pas à comparer deux puces." },
  { id: "inference", term: "Inférence", desk: "IA", definition: "Utilisation d'un modèle déjà entraîné pour produire une réponse. Ce n'est pas l'entraînement." },
  { id: "entrainement", term: "Entraînement", desk: "IA", definition: "Phase où le modèle ajuste ses poids à partir de données. Elle coûte beaucoup plus cher que l'inférence." },
  { id: "contexte", term: "Contexte", desk: "IA", definition: "Quantité de texte que le modèle peut prendre en compte d'un coup. Plus de contexte n'implique pas une meilleure exactitude." },
  { id: "hallucination", term: "Hallucination", desk: "IA", definition: "Réponse fluide mais fausse. Un modèle peut inventer une source, un chiffre ou une citation." },
  { id: "llm", term: "LLM", desk: "IA", definition: "Grand modèle de langage. Il prédit la suite d'un texte. Ce n'est pas une base de faits vérifiée." },
  { id: "agent", term: "Agent", desk: "IA", definition: "Programme qui enchaîne des actions (outils, navigation, code) à partir d'un modèle. L'autonomie annoncée se vérifie sur la tâche réelle." },
  { id: "rag", term: "RAG", desk: "IA", definition: "Génération augmentée par la recherche. Le modèle répond en s'appuyant sur des documents récupérés, qui restent à citer." },
  { id: "poids", term: "Poids", desk: "IA", definition: "Paramètres numériques du modèle. Leur publication, leur licence et leur taille sont des informations distinctes." },
  { id: "dlss", term: "DLSS / FSR", desk: "Gaming", definition: "Techniques d'upscaling et de génération d'images. Le chiffre d'images par seconde dépend du mode choisi." },
  { id: "raytracing", term: "Ray tracing", desk: "Gaming", definition: "Calcul de rayons pour certains effets de lumière. Son coût varie selon ce que le jeu trace vraiment." },
  { id: "early", term: "Accès anticipé", desk: "Gaming", definition: "Version jouable mais non terminée, vendue avant la sortie. Le contenu peut changer ou ne jamais aboutir." },
  { id: "live", term: "Live service", desk: "Gaming", definition: "Jeu conçu pour durer avec des saisons, une boutique ou un serveur. La fermeture des serveurs retire souvent le jeu." },
  { id: "esport", term: "Esport", desk: "Gaming", definition: "Compétition de jeu vidéo. Un résultat de tournoi n'est pas un chiffre de vente." },
  { id: "jourun", term: "Jour un", desk: "Gaming", definition: "Correctif ou contenu publié le jour de la sortie. Il signale souvent un jeu encore instable." },
  { id: "cve", term: "CVE", desk: "Informatique", definition: "Identifiant public d'une faille. Le numéro ne dit pas, à lui seul, si elle est exploitée." },
  { id: "zero", term: "Zero-day", desk: "Informatique", definition: "Faille utilisée avant qu'un correctif n'existe. Le délai annoncé par l'éditeur est une information à sourcer." },
  { id: "cloud", term: "Cloud", desk: "Informatique", definition: "Informatique louée chez un fournisseur. La région, le service et le prix sont des faits distincts." },
  { id: "oss", term: "Open source", desk: "Informatique", definition: "Code publié sous une licence qui dit ce qu'on peut en faire. « Ouvert » sans licence ne suffit pas." },
  { id: "benchmark", term: "Benchmark", desk: "Industrie", definition: "Mesure comparée. Sans le protocole (scène, réglages, pilote, machine), deux chiffres ne se comparent pas." },
];
