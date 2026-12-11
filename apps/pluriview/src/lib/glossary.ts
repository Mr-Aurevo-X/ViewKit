/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { UiLang } from "./types";

export type GlossaryEntry = {
  id: string;
  topic: "politique" | "droit" | "economie";
  term: Record<UiLang, string>;
  definition: Record<UiLang, string>;
};

/** Définitions générales, rédigées pour l'app. Aucune n'est copiée d'une source. */
export const GLOSSARY: GlossaryEntry[] = [
  {
    id: "moniteur",
    topic: "droit",
    term: { fr: "Moniteur belge", en: "Belgian Official Gazette", nl: "Belgisch Staatsblad" },
    definition: {
      fr: "Journal officiel de la Belgique. Une loi y est publiée avant d'entrer en vigueur.",
      en: "Belgium's official journal. A law is published there before it takes effect.",
      nl: "Het officiële publicatieblad van België. Een wet wordt er bekendgemaakt voor ze in werking treedt.",
    },
  },
  {
    id: "jorf",
    topic: "droit",
    term: { fr: "Journal officiel (JORF)", en: "French Official Journal (JORF)", nl: "Frans Publicatieblad (JORF)" },
    definition: {
      fr: "Journal officiel de la République française. Il publie les lois, décrets et arrêtés.",
      en: "The official journal of the French Republic. It publishes laws, decrees and orders.",
      nl: "Het publicatieblad van de Franse Republiek. Het publiceert wetten, decreten en besluiten.",
    },
  },
  {
    id: "memorial",
    topic: "droit",
    term: { fr: "Mémorial A", en: "Mémorial A", nl: "Mémorial A" },
    definition: {
      fr: "Recueil de législation du Luxembourg, publié sur Legilux.",
      en: "Luxembourg's collection of legislation, published on Legilux.",
      nl: "De wetgevingsverzameling van Luxemburg, gepubliceerd op Legilux.",
    },
  },
  {
    id: "joue",
    topic: "droit",
    term: { fr: "Journal officiel de l'UE", en: "Official Journal of the EU", nl: "Publicatieblad van de EU" },
    definition: {
      fr: "Publication où paraissent les actes de l'Union européenne, consultable sur EUR-Lex.",
      en: "The publication of European Union acts, available on EUR-Lex.",
      nl: "De publicatie van de handelingen van de Europese Unie, raadpleegbaar op EUR-Lex.",
    },
  },
  {
    id: "promulgation",
    topic: "droit",
    term: { fr: "Promulgation", en: "Promulgation", nl: "Afkondiging" },
    definition: {
      fr: "Acte par lequel le chef de l'État constate qu'une loi a été adoptée et la rend exécutoire.",
      en: "The act by which the head of state records that a law was passed and makes it enforceable.",
      nl: "De handeling waarbij het staatshoofd vaststelt dat een wet is aangenomen en ze uitvoerbaar maakt.",
    },
  },
  {
    id: "projet-proposition",
    topic: "droit",
    term: { fr: "Projet et proposition de loi", en: "Government bill and private member's bill", nl: "Wetsontwerp en wetsvoorstel" },
    definition: {
      fr: "Un projet de loi vient du gouvernement. Une proposition de loi vient d'un ou de plusieurs parlementaires.",
      en: "A government bill comes from the government. A private member's bill comes from one or more members of parliament.",
      nl: "Een wetsontwerp komt van de regering. Een wetsvoorstel komt van een of meer parlementsleden.",
    },
  },
  {
    id: "reglement-directive",
    topic: "droit",
    term: { fr: "Règlement et directive", en: "Regulation and directive", nl: "Verordening en richtlijn" },
    definition: {
      fr: "Un règlement européen s'applique directement dans tous les États membres. Une directive fixe un objectif que chaque État transpose dans son droit.",
      en: "An EU regulation applies directly in every member state. A directive sets a goal that each state transposes into its own law.",
      nl: "Een Europese verordening geldt rechtstreeks in alle lidstaten. Een richtlijn legt een doel vast dat elke staat omzet in zijn eigen recht.",
    },
  },
  {
    id: "trilogue",
    topic: "politique",
    term: { fr: "Trilogue", en: "Trilogue", nl: "Triloog" },
    definition: {
      fr: "Négociation informelle entre le Parlement européen, le Conseil et la Commission pour rapprocher leurs positions sur un texte.",
      en: "Informal negotiation between the European Parliament, the Council and the Commission to bring their positions on a text closer.",
      nl: "Informeel overleg tussen het Europees Parlement, de Raad en de Commissie om hun standpunten over een tekst dichter bij elkaar te brengen.",
    },
  },
  {
    id: "commission",
    topic: "politique",
    term: { fr: "Commission parlementaire", en: "Parliamentary committee", nl: "Parlementaire commissie" },
    definition: {
      fr: "Groupe restreint de parlementaires qui examine un texte avant le vote en séance plénière.",
      en: "A small group of members of parliament that examines a text before the plenary vote.",
      nl: "Een beperkte groep parlementsleden die een tekst onderzoekt voor de stemming in de plenaire vergadering.",
    },
  },
  {
    id: "majorite-absolue",
    topic: "politique",
    term: { fr: "Majorité absolue", en: "Absolute majority", nl: "Volstrekte meerderheid" },
    definition: {
      fr: "Plus de la moitié des voix prises en compte. La règle exacte dépend de l'assemblée et du texte voté.",
      en: "More than half of the votes counted. The exact rule depends on the assembly and the text being voted on.",
      nl: "Meer dan de helft van de meegetelde stemmen. De precieze regel hangt af van de assemblee en de gestemde tekst.",
    },
  },
  {
    id: "affaires-courantes",
    topic: "politique",
    term: { fr: "Affaires courantes", en: "Caretaker government", nl: "Lopende zaken" },
    definition: {
      fr: "Situation d'un gouvernement démissionnaire qui ne gère plus que les décisions urgentes ou ordinaires.",
      en: "A government that has resigned and only handles urgent or routine decisions.",
      nl: "Een ontslagnemende regering die alleen nog dringende of gewone beslissingen neemt.",
    },
  },
  {
    id: "pib",
    topic: "economie",
    term: { fr: "PIB", en: "GDP", nl: "bbp" },
    definition: {
      fr: "Produit intérieur brut : valeur de la production d'un pays sur une période.",
      en: "Gross domestic product: the value of a country's output over a period.",
      nl: "Bruto binnenlands product: de waarde van de productie van een land over een periode.",
    },
  },
  {
    id: "deficit",
    topic: "economie",
    term: { fr: "Déficit public", en: "Government deficit", nl: "Overheidstekort" },
    definition: {
      fr: "Écart entre les dépenses et les recettes des administrations publiques sur une année, souvent exprimé en pourcentage du PIB.",
      en: "The gap between public spending and revenue over a year, often expressed as a share of GDP.",
      nl: "Het verschil tussen de uitgaven en de ontvangsten van de overheid over een jaar, vaak uitgedrukt als percentage van het bbp.",
    },
  },
  {
    id: "taux-depot",
    topic: "economie",
    term: { fr: "Taux de la facilité de dépôt", en: "Deposit facility rate", nl: "Depositorente" },
    definition: {
      fr: "Taux que la Banque centrale européenne verse aux banques qui lui confient des liquidités jusqu'au lendemain.",
      en: "The rate the European Central Bank pays banks that deposit liquidity with it overnight.",
      nl: "De rente die de Europese Centrale Bank betaalt aan banken die tot de volgende dag liquiditeiten bij haar plaatsen.",
    },
  },
  {
    id: "inflation",
    topic: "economie",
    term: { fr: "Inflation", en: "Inflation", nl: "Inflatie" },
    definition: {
      fr: "Hausse générale et durable des prix. Dans la zone euro, elle est mesurée par l'indice IPCH.",
      en: "A general and lasting rise in prices. In the euro area it is measured by the HICP index.",
      nl: "Een algemene en aanhoudende stijging van de prijzen. In de eurozone wordt ze gemeten met de HICP-index.",
    },
  },
];
