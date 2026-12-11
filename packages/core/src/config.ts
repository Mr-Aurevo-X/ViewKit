// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Ce qui distingue une View des autres. Tout le reste vient de @viewkit/core.
 * Le contenu de ce type grandira à chaque module migré (voir docs/MIGRATION.md).
 */
export interface ViewConfig {
  /** Identifiant court : "pluriview", "cryptoview", "gamingview". */
  id: string;
  /** Nom affiché dans la barre de titre. */
  name: string;
  /** Dépôt public des releases, au format "proprietaire/depot". */
  releasesRepo: string;
  /** Langue par défaut de l'interface. */
  defaultLocale: "fr" | "en" | "nl";
}

const ID = /^[a-z][a-z0-9-]{1,31}$/;
const REPO = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;

/** Vérifie une configuration et renvoie la liste des erreurs (vide si tout va bien). */
export function validateViewConfig(config: ViewConfig): string[] {
  const errors: string[] = [];
  if (!ID.test(config.id)) errors.push(`id invalide : "${config.id}"`);
  if (config.name.trim() === "") errors.push("name est vide");
  if (!REPO.test(config.releasesRepo)) errors.push(`releasesRepo invalide : "${config.releasesRepo}"`);
  return errors;
}

/** Aide au typage : `export default defineView({...})` dans chaque app. */
export function defineView(config: ViewConfig): ViewConfig {
  const errors = validateViewConfig(config);
  if (errors.length > 0) throw new Error(`Configuration ${config.id} : ${errors.join(", ")}`);
  return config;
}
