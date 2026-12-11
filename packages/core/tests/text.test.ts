// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BASE_STOP_WORDS,
  brandOf,
  canonicalUrl,
  cleanText,
  clip,
  decodeEntities,
  domainOf,
  fnv1a,
  isCommonAnchor,
  isGuide,
  jaccard,
  normalizeTitle,
  productTokens,
  removeBlocks,
  safeHttpUrl,
  sharedCount,
  stripTags,
  titleAnchors,
  titleTokens,
} from "../src/text.ts";
import { CRYPTO_GUIDE_PATTERN, GAMING_GUIDE_PATTERN, PLURI_ANCHOR_ALIASES, PLURI_EXTRA_STOP_WORDS } from "./fixtures/view-text.ts";

const pluri = { aliases: PLURI_ANCHOR_ALIASES, extraStopWords: PLURI_EXTRA_STOP_WORDS };
const sorted = (set: Set<string>) => [...set].sort();

// --- Entités ---

test("decodeEntities : entités nommées et numériques", () => {
  assert.equal(decodeEntities("&#233;t&#xE9;"), "été");
  assert.equal(decodeEntities("&laquo;&nbsp;Oui&nbsp;&raquo; &AMP; &hellip;"), "« Oui » & …");
  assert.equal(decodeEntities("tiret&shy;conditionnel"), "tiretconditionnel");
  assert.equal(decodeEntities("&inconnue; &amp"), "&inconnue; &amp");
});

test("decodeEntities : un point de code hors Unicode reste tel quel (CryptoView)", () => {
  assert.equal(decodeEntities("A &#1114112; B"), "A &#1114112; B");
  assert.equal(decodeEntities("A &#x110000; B"), "A &#x110000; B");
  assert.equal(decodeEntities("A &#x10FFFF; B"), "A \u{10FFFF} B");
});

// --- Balises ---

test("removeBlocks : retire ou déballe les blocs, garde un bloc jamais fermé", () => {
  assert.equal(removeBlocks("a<SCRIPT>x</script>b", "<script", "</script>"), "a b");
  assert.equal(removeBlocks("<![CDATA[x]]> et <![CDATA[y]]>", "<![CDATA[", "]]>", true), "x et y");
  assert.equal(removeBlocks("a<script>x() b", "<script", "</script>"), "a<script>x() b");
  // Usage de CryptoView (rss.ts) : retirer description et contenu avant de chercher le lien.
  assert.equal(removeBlocks("<link>a</link><description>x</description>", "<description", "</description>"), "<link>a</link> ");
});

test("stripTags : un `<` n'ouvre une balise que devant une lettre, `!` ou `/` + lettre", () => {
  assert.equal(stripTags("a<b>gras</b>c"), "a gras c");
  assert.equal(stripTags("<!-- note -->x"), " x");
  assert.equal(stripTags("si 3 < 4 et 5 > 2"), "si 3 < 4 et 5 > 2");
  assert.equal(stripTags("x <> y </ z>"), "x <> y </ z>");
  assert.equal(stripTags("2 < 3 sans fermeture"), "2 < 3 sans fermeture");
  assert.equal(stripTags("a <b et c"), "a <b et c");
});

test("cleanText : comparaisons et entités gardées (PluriView)", () => {
  assert.equal(cleanText("Le taux passe de 3 % &lt; 4 % selon la BCE, soit > prévu"), "Le taux passe de 3 % < 4 % selon la BCE, soit > prévu");
  assert.equal(cleanText("&lt;p&gt;Chapeau &lt;b&gt;gras&lt;/b&gt;&lt;/p&gt;"), "Chapeau gras");
  assert.equal(cleanText("si 3 < 4 et 5 > 2 alors"), "si 3 < 4 et 5 > 2 alors");
});

test("cleanText : balises, CDATA et scripts retirés (CryptoView)", () => {
  assert.equal(cleanText("<![CDATA[<p>Les ETF &amp; les <b>baleines</b></p>]]><script>x()</script>"), "Les ETF & les baleines");
  assert.equal(cleanText("2 < 3 sans fermeture"), "2 < 3 sans fermeture");
  assert.equal(cleanText("Market update &amp;amp;#1114112;"), "Market update &#1114112;");
  assert.equal(cleanText("a<style>p{color:red}</style>b"), "a b");
  assert.equal(cleanText("  plusieurs\n\n  espaces\t "), "plusieurs espaces");
});

test("cleanText : temps linéaire sur un flux piégé", () => {
  const started = performance.now();
  assert.equal(cleanText("<".repeat(1_400_000)).length, 1_400_000);
  assert.equal(cleanText("<a".repeat(200_000)).length, 400_000);
  cleanText("<script".repeat(200_000));
  cleanText("<![CDATA[".repeat(200_000));
  cleanText("&#".repeat(200_000));
  assert.ok(performance.now() - started < 2000, "le nettoyage doit rester rapide");
});

test("clip : coupe sur un mot, sans casser un emoji (PluriView)", () => {
  assert.equal(clip("court", 10), "court");
  assert.equal(clip("un deux trois quatre cinq", 16), "un deux trois…");
  assert.equal(clip("abcdefghijklmnop", 10), "abcdefghij…");
  const cut = clip(`${"a".repeat(9)}${"\u{1F600}".repeat(3)}`, 10);
  assert.equal(cut, `${"a".repeat(9)}\u{1F600}…`);
  assert.ok(!/[\uD800-\uDBFF]…$/.test(cut), cut);
});

// --- Empreintes et URL ---

test("fnv1a : empreinte stable sur 8 caractères hexadécimaux", () => {
  assert.equal(fnv1a(""), "811c9dc5");
  assert.equal(fnv1a("a"), "e40c292c");
  assert.match(fnv1a("https://www.lesoir.be/a"), /^[0-9a-f]{8}$/);
});

test("safeHttpUrl et canonicalUrl : http(s) seulement, sans ancre ni utm", () => {
  assert.equal(safeHttpUrl(" https://ex.org/a?utm_source=x&id=2&utm_campaign=y#top "), "https://ex.org/a?id=2");
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("ftp://ex.org/a"), null);
  assert.equal(safeHttpUrl("pas une url"), null);
  assert.equal(canonicalUrl("https://ex.org/a#b"), "https://ex.org/a");
  assert.equal(canonicalUrl("  pas une url "), "pas une url");
});

test("domainOf et brandOf (PluriView)", () => {
  assert.equal(domainOf("https://www.lesoir.be/a"), "lesoir.be");
  assert.equal(domainOf("pas une url"), "pas une url");
  assert.equal(brandOf("https://plus.lesoir.be/a"), "lesoir");
  assert.equal(brandOf("https://www.euractiv.fr/a"), "euractiv");
  assert.equal(brandOf("https://euractiv.com/a"), "euractiv");
  assert.equal(brandOf("https://www.bbc.co.uk/news"), "bbc");
  assert.equal(brandOf("https://ec.europa.eu/x"), "ec");
  assert.equal(brandOf("http://localhost/x"), "localhost");
});

// --- Jetons de titre ---

test("normalizeTitle : minuscules, sans accents ni ponctuation", () => {
  assert.equal(normalizeTitle("  L'Élysée : « Réforme » ! "), "l elysee reforme");
});

test("titleTokens : base FR/EN commune (CryptoView, GamingView)", () => {
  assert.ok(titleTokens("The Bitcoin ETF").includes("bitcoin"));
  assert.ok(titleTokens("The NVIDIA card").includes("nvidia"));
  assert.deepEqual(titleTokens("Les ventes de la PS5 dans 12 pays en 2026"), ["ventes", "ps5", "pays"]);
  assert.ok(BASE_STOP_WORDS.has("the") && !BASE_STOP_WORDS.has("het"));
  // Sans ajouts, les mots néerlandais et allemands comptent, comme aujourd'hui chez CryptoView et GamingView.
  assert.deepEqual(titleTokens("het van der die und mit"), ["het", "van", "der", "die", "und", "mit"]);
});

test("titleTokens : mots vides ajoutés par la View (PluriView)", () => {
  assert.deepEqual(titleTokens("het van een voor met niet der die und mit", PLURI_EXTRA_STOP_WORDS), []);
  assert.deepEqual(titleTokens("Het weer van de week", PLURI_EXTRA_STOP_WORDS), ["weer", "week"]);
});

test("productTokens : le nombre collé au nom (GamingView)", () => {
  assert.ok(productTokens("RTX 5090").includes("rtx5090"));
  assert.deepEqual(productTokens("La Switch 2 et la PS5 Pro"), ["ps5"]);
});

test("isGuide : motif de la View (PluriView, GamingView)", () => {
  assert.equal(isGuide("Bon plan : la soluce complète", "", GAMING_GUIDE_PATTERN), true);
  assert.equal(isGuide("Le budget fédéral est adopté", "", GAMING_GUIDE_PATTERN), false);
  assert.equal(isGuide("Où trouver le coffre", "Astuce", GAMING_GUIDE_PATTERN), true);
});

test("isGuide : motif de la View (CryptoView)", () => {
  assert.equal(isGuide("Comment acheter du Bitcoin en 2026", "", CRYPTO_GUIDE_PATTERN), true);
  assert.equal(isGuide("Bitcoin price prediction 2026", "", CRYPTO_GUIDE_PATTERN), true);
  assert.equal(isGuide("Bitcoin miners sell as hashprice falls", "", CRYPTO_GUIDE_PATTERN), false);
  assert.equal(isGuide("Sponsorisé : un nouveau jeton", "", CRYPTO_GUIDE_PATTERN), true);
});

test("isGuide : un motif avec drapeau g répond pareil à chaque appel", () => {
  const global = /soluce/gi;
  assert.equal(isGuide("La soluce", "", global), true);
  assert.equal(isGuide("La soluce", "", global), true);
});

// --- Ancres de titre (PluriView) ---

test("titleAnchors : noms et nombres, d'une langue à l'autre", () => {
  assert.deepEqual(sorted(titleAnchors("Budget : Bart De Wever et Conner Rousseau trouvent un accord sur 2,5 milliards pour 2027", pluri)), ["2.5", "rousseau", "wever"]);
  assert.deepEqual(sorted(titleAnchors("De Wever en Rousseau bereiken akkoord over 2.5 miljard", pluri)), ["2.5", "rousseau", "wever"]);
  assert.deepEqual(sorted(titleAnchors("VIDEO - Le roi Philippe reçu à Luxembourg", pluri)), ["luxembourg", "philippe"]);
});

test("titleAnchors : institutions et lieux traduits par la table d'alias", () => {
  assert.deepEqual(sorted(titleAnchors("Le cabinet de la ministre de la Justice Annelies Verlinden perquisitionné", pluri)), ["justice", "verlinden"]);
  assert.deepEqual(
    sorted(titleAnchors("Huiszoeking op kabinet minister van Justitie Annelies Verlinden: ‘Politie is aantal documenten komen ophalen’", pluri)),
    ["justice", "police", "verlinden"],
  );
  assert.ok(titleAnchors("Brussel krijgt nieuwe tram", pluri).has("bruxelles"));
  assert.ok(isCommonAnchor("bruxelles", PLURI_ANCHOR_ALIASES));
  assert.ok(!isCommonAnchor("verlinden", PLURI_ANCHOR_ALIASES));
});

test("titleAnchors : sans table d'alias, un lieu seul en début de phrase est ignoré", () => {
  assert.ok(!titleAnchors("Brussel krijgt nieuwe tram").has("bruxelles"));
  assert.ok(!titleAnchors("Brussel krijgt nieuwe tram").has("brussel"));
  assert.deepEqual(sorted(titleAnchors("Nintendo annonce la Switch 2 avec Mario")), ["mario", "switch"]);
});

test("titleAnchors : années, chiffres seuls et mots de rubrique ne comptent pas", () => {
  assert.deepEqual(sorted(titleAnchors("Bilan 2026 : 3 raisons et 12 mesures", pluri)), ["12"]);
  assert.deepEqual(sorted(titleAnchors("Le direct : Interview Live avec Macron", pluri)), ["macron"]);
});

// --- Ensembles ---

test("jaccard et sharedCount", () => {
  const a = new Set(["a", "b", "c"]);
  const b = new Set(["b", "c", "d"]);
  assert.equal(sharedCount(a, b), 2);
  assert.equal(jaccard(a, b), 0.5);
  assert.equal(jaccard(a, new Set()), 0);
  assert.equal(jaccard(new Set(), new Set()), 0);
});
