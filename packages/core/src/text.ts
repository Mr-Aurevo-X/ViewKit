// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Nettoyage de texte, URL et jetons de titre communs aux View.
 * Version commune à PluriView, CryptoView et GamingView (voir docs/MIGRATION.md).
 *
 * Tout ce qui lit du contenu de flux (`decodeEntities`, `cleanText`, `removeBlocks`, `stripTags`)
 * tourne en temps linéaire et ne lève pas d'exception : un flux piégé ne doit ni bloquer ni planter le lecteur.
 */

// --- Entités HTML ---

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  eacute: "é",
  egrave: "è",
  ecirc: "ê",
  agrave: "à",
  acirc: "â",
  ugrave: "ù",
  ucirc: "û",
  icirc: "î",
  ocirc: "ô",
  ccedil: "ç",
  euml: "ë",
  iuml: "ï",
  ouml: "ö",
  uuml: "ü",
  auml: "ä",
  shy: "",
};

const MAX_CODE_POINT = 0x10ffff;

function fromCode(code: number, all: string): string {
  // Hors de la plage Unicode, String.fromCodePoint lève une RangeError : on garde le texte tel quel.
  return Number.isInteger(code) && code >= 0 && code <= MAX_CODE_POINT ? String.fromCodePoint(code) : all;
}

/** Décode les entités nommées courantes et numériques. Une entité inconnue ou invalide reste telle quelle. */
export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]{1,8}|#[0-9]{1,8}|[a-z]{1,10});/gi, (all, entity: string) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith("#x")) return fromCode(Number.parseInt(lower.slice(2), 16), all);
    if (lower.startsWith("#")) return fromCode(Number.parseInt(lower.slice(1), 10), all);
    return NAMED[lower] ?? all;
  });
}

// --- Balises ---

/**
 * Retire chaque bloc `open … close` (insensible à la casse) en une seule passe.
 * Avec `keepInner`, garde le contenu du bloc et ne retire que les bornes.
 * Un bloc ouvert et jamais fermé est gardé tel quel : pas de retour en arrière, coût linéaire.
 */
export function removeBlocks(text: string, open: string, close: string, keepInner = false): string {
  const lower = text.toLowerCase();
  const openLower = open.toLowerCase();
  const closeLower = close.toLowerCase();
  let out = "";
  let from = 0;
  for (;;) {
    const start = lower.indexOf(openLower, from);
    if (start < 0) break;
    const end = lower.indexOf(closeLower, start + openLower.length);
    if (end < 0) break;
    out += text.slice(from, start) + (keepInner ? text.slice(start + open.length, end) : " ");
    from = end + closeLower.length;
  }
  return out + text.slice(from);
}

const LETTER = /[A-Za-z]/;

/** Vrai si le `<` à la position `index` ouvre une balise : suivi d'une lettre, de `!`, ou de `/` puis d'une lettre. */
function opensTag(text: string, index: number): boolean {
  const next = text[index + 1] ?? "";
  if (next === "!" || LETTER.test(next)) return true;
  return next === "/" && LETTER.test(text[index + 2] ?? "");
}

/**
 * Remplace chaque balise `<…>` par une espace, en une passe.
 * Un `<` qui n'ouvre pas de balise (« 3 < 4 », « <> ») reste du texte, comme un `<` jamais refermé.
 */
export function stripTags(text: string): string {
  let out = "";
  let from = 0;
  let search = 0;
  for (;;) {
    const start = text.indexOf("<", search);
    if (start < 0) break;
    if (!opensTag(text, start)) {
      search = start + 1;
      continue;
    }
    const end = text.indexOf(">", start + 1);
    if (end < 0) break;
    out += `${text.slice(from, start)} `;
    from = end + 1;
    search = from;
  }
  return out + text.slice(from);
}

/** Texte brut d'un champ de flux : CDATA, entités (même doublement encodées), scripts, styles et balises retirés. */
export function cleanText(raw: string): string {
  const withoutCdata = removeBlocks(raw, "<![CDATA[", "]]>", true);
  const decoded = decodeEntities(decodeEntities(withoutCdata));
  const stripped = stripTags(removeBlocks(removeBlocks(decoded, "<script", "</script>"), "<style", "</style>"));
  return decodeEntities(stripped).replace(/\s+/g, " ").trim();
}

/** Coupe à `max` caractères (pas unités UTF-16 : un emoji n'est jamais coupé en deux), si possible sur un mot. */
export function clip(text: string, max: number): string {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  const slice = chars.slice(0, max).join("");
  const cut = slice.lastIndexOf(" ");
  return `${(cut > max * 0.6 ? slice.slice(0, cut) : slice).trim()}…`;
}

// --- Empreintes et URL ---

/** Empreinte FNV-1a 32 bits, en 8 caractères hexadécimaux. */
export function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

const TRACKING_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id"];

/** URL http(s) sans ancre ni paramètres utm_*, ou null si ce n'en est pas une. */
export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    for (const key of TRACKING_PARAMS) url.searchParams.delete(key);
    return url.toString();
  } catch {
    return null;
  }
}

/** Forme canonique d'une URL pour comparer des liens ; la valeur nettoyée si ce n'est pas une URL http(s). */
export function canonicalUrl(value: string): string {
  return safeHttpUrl(value) ?? value.trim();
}

/** Nom d'hôte sans « www. », ou la valeur telle quelle si ce n'est pas une URL. */
export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const SECOND_LEVEL = new Set(["co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "co.jp", "com.br", "co.nz", "europa.eu"]);

/** Marque du domaine : « lesoir » pour plus.lesoir.be, « euractiv » pour euractiv.fr et euractiv.com. */
export function brandOf(url: string): string {
  const labels = domainOf(url).toLowerCase().split(".").filter(Boolean);
  if (labels.length < 2) return labels[0] ?? url;
  const tail = labels.slice(-2).join(".");
  if (SECOND_LEVEL.has(tail) && labels.length >= 3) return labels[labels.length - 3] ?? tail;
  return labels[labels.length - 2] ?? tail;
}

// --- Jetons de titre ---

/** Mots vides communs (français et anglais). Chaque View peut en ajouter pour ses autres langues. */
export const BASE_STOP_WORDS: ReadonlySet<string> = new Set([
  "the", "and", "for", "with", "from", "that", "this", "its", "are", "was", "has", "have", "will", "into", "over",
  "after", "before", "about", "your", "their", "les", "des", "une", "dans", "pour", "avec", "sur", "par", "est",
  "son", "ses", "aux", "plus", "pas", "qui", "que", "dont", "comme", "cette", "ces", "new", "via", "how", "why",
  "what", "when", "where", "all", "but", "not", "you", "our", "his", "her", "out", "off", "per",
]);

const NO_WORDS: ReadonlySet<string> = new Set();

function isStopWord(token: string, extra: ReadonlySet<string>): boolean {
  return BASE_STOP_WORDS.has(token) || extra.has(token);
}

/** Minuscules, sans accents, seulement lettres a-z et chiffres séparés par une espace. */
export function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Mots significatifs d'un titre : plus de 2 lettres, ni mot vide, ni nombre seul.
 * `extraStopWords` complète `BASE_STOP_WORDS` (ex. néerlandais et allemand chez PluriView).
 */
export function titleTokens(value: string, extraStopWords: ReadonlySet<string> = NO_WORDS): string[] {
  return normalizeTitle(value)
    .split(" ")
    .filter((token) => token.length > 2 && !isStopWord(token, extraStopWords) && !/^\d+$/.test(token));
}

/** Références produit, le nombre collé au nom : « RTX 5090 » donne « rtx5090 ». */
export function productTokens(value: string): string[] {
  const glued = normalizeTitle(value).replace(/\b([a-z]{1,8})\s+(\d{2,5}[a-z]*)\b/g, "$1$2");
  return glued.split(" ").filter((token) => /[a-z]/.test(token) && /\d/.test(token) && token.length >= 3);
}

/**
 * Vrai si le titre ou la catégorie correspond au motif de la View (guides, contenus sponsorisés…).
 * Chaque View fournit son motif ; un drapeau `g` éventuel ne laisse pas d'état entre deux appels.
 */
export function isGuide(title: string, category: string, pattern: RegExp): boolean {
  pattern.lastIndex = 0;
  return pattern.test(`${category} ${title}`);
}

// --- Ancres de titre ---

/** Mots en capitale qui ne désignent personne : rubriques, formats, articles en début de nom. */
const ANCHOR_STOP = new Set(["video", "live", "direct", "update", "breaking", "exclusief", "interview", "analyse", "opinie", "edito", "podcast", "photos"]);

/** Particules qui relient les mots d'un nom propre (« Bart De Wever », « Ursula von der Leyen »). */
const JOINERS = new Set(["de", "van", "der", "den", "von", "du", "la", "le", "di", "da"]);

export interface AnchorOptions {
  /**
   * Institutions et lieux qui changent de nom d'une langue à l'autre, ramenés à une forme commune
   * (« brussel » → « bruxelles »). Chaque forme commune doit aussi être sa propre clé.
   * Propre à chaque View ; aucune par défaut.
   */
  aliases?: ReadonlyMap<string, string>;
  /** Mots vides en plus de `BASE_STOP_WORDS`. */
  extraStopWords?: ReadonlySet<string>;
}

const NO_ALIASES: ReadonlyMap<string, string> = new Map();

/** Vrai pour une institution ou un lieu de la table d'alias : utile en appoint, jamais suffisant seul. */
export function isCommonAnchor(anchor: string, aliases: ReadonlyMap<string, string>): boolean {
  return aliases.has(anchor);
}

/**
 * Ancres d'un titre, identiques d'une langue à l'autre : les noms propres, ramenés à leur dernier mot
 * (« Bart De Wever » et « De Wever » donnent « wever »), et les nombres (« 2,5 » donne « 2.5 »).
 * Les années et les chiffres seuls ne comptent pas. Un mot en capitale seul en début de phrase est ignoré,
 * sauf s'il figure dans la table d'alias.
 */
export function titleAnchors(title: string, options: AnchorOptions = {}): Set<string> {
  const aliases = options.aliases ?? NO_ALIASES;
  const extraStopWords = options.extraStopWords ?? NO_WORDS;
  const anchors = new Set<string>();
  const pattern = /\d+(?:[.,]\d+)?|[\p{L}][\p{L}'’-]*|[:.!?–—|-]/gu;
  let sequence: string[] = [];
  let sequenceStartsSentence = false;
  let sentenceStart = true;
  const close = () => {
    const keys = sequence.map((word) => normalizeTitle(word.replace(/^[\p{L}]{1,2}['’]/u, "")).replace(/ /g, ""));
    const last = keys[keys.length - 1];
    if (last && !(keys.length === 1 && sequenceStartsSentence && !aliases.has(last))) {
      // Les institutions et les lieux connus comptent même au milieu d'un nom (« la Justice Annelies Verlinden »).
      for (const key of keys.slice(0, -1)) {
        const alias = aliases.get(key);
        if (alias) anchors.add(alias);
      }
      const key = aliases.get(last) ?? last;
      if (key.length >= 3 && !isStopWord(key, extraStopWords) && !ANCHOR_STOP.has(key)) anchors.add(key);
    }
    sequence = [];
  };
  const words = title.match(pattern) ?? [];
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index] ?? "";
    if (/^[:.!?–—|-]$/.test(word)) {
      close();
      sentenceStart = true;
      continue;
    }
    if (/^\d/.test(word)) {
      close();
      const number = word.replace(",", ".");
      if (!/^(19|20)\d{2}$/.test(number) && !/^\d$/.test(number)) anchors.add(number);
      sentenceStart = false;
      continue;
    }
    const capital = /^\p{Lu}/u.test(word);
    const next = words[index + 1] ?? "";
    const joiner = sequence.length > 0 && JOINERS.has(word.toLowerCase()) && /^\p{Lu}/u.test(next);
    if (capital || joiner) {
      if (sequence.length === 0) sequenceStartsSentence = sentenceStart;
      sequence.push(word);
    } else {
      close();
    }
    sentenceStart = false;
  }
  close();
  return anchors;
}

// --- Ensembles ---

/** Indice de Jaccard de deux ensembles ; 0 si l'un est vide. */
export function jaccard(left: ReadonlySet<string>, right: ReadonlySet<string>): number {
  if (left.size === 0 || right.size === 0) return 0;
  const shared = sharedCount(left, right);
  return shared / (left.size + right.size - shared);
}

/** Nombre d'éléments communs à deux ensembles. */
export function sharedCount(left: ReadonlySet<string>, right: ReadonlySet<string>): number {
  let shared = 0;
  for (const token of left) if (right.has(token)) shared += 1;
  return shared;
}
