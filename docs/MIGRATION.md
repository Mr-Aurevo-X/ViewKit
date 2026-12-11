# Migration des View vers ViewKit

Relevé du 10 décembre 2026 sur les anciens dépôts Plurivue (ancien nom de PluriView), CryptoView et GamingView.

## Fichiers présents dans les trois View

Un seul est identique dans deux apps (`lib/reader-store.ts`). Tous les autres ont divergé. Nombre de lignes PluriView / CryptoView / GamingView :

| Fichier | P | C | G | Piste |
| --- | --- | --- | --- | --- |
| `lib/filter.ts` | 24 | 24 | 27 | **fait et branché** (voir journal) |
| `lib/reader-store.ts` | 65 | 69 | 65 | cœur |
| `lib/settings.ts` | 86 | 88 | 88 | cœur |
| `lib/types.ts` | 124 | 130 | 126 | **fait et branché** (voir journal) |
| `lib/cluster.ts` | 114 | 112 | 108 | **fait et branché** (voir journal) |
| `lib/format.ts` | 118 | 98 | 89 | **fait et branché** (voir journal) |
| `lib/text.ts` | 270 | 185 | 153 | **fait et branché** (voir journal) |
| `lib/rss.ts` | 123 | 168 | 133 | cœur |
| `lib/feeds.ts` | 132 | 133 | 152 | cœur, sources via la config |
| `lib/wire.ts` | 213 | 160 | 166 | cœur |
| `lib/desktop.ts` | 52 | 84 | 77 | cœur (Tauri) |
| `lib/appVersion.ts` | 7 | 4 | 7 | reste dans chaque app |
| `lib/desks.ts` | 39 | 73 | 117 | config de chaque View |
| `lib/glossary.ts` | 168 | 41 | 41 | cœur + données par View |
| `i18n/index.ts` | 128 | 151 | 142 | cœur |
| `i18n/messages.ts` | 691 | 720 | 525 | textes communs dans le cœur, textes propres dans l'app |
| `components/title-bar.tsx` | 95 | 76 | 82 | cœur |
| `components/i18n-provider.tsx` | 79 | 98 | 101 | cœur |
| `components/story-bits.tsx` | 215 | 190 | 192 | cœur |
| `components/sources-settings.tsx` | 186 | 266 | 184 | cœur |
| `components/reader-panels.tsx` | 447 | 494 | 541 | cœur, avec points d'extension |
| `components/app-shell.tsx` | 527 | 598 | 510 | cœur, avec points d'extension |
| `App.tsx`, `main.tsx` | | | | restent dans chaque app |

CryptoView et GamingView ont aussi en commun `lib/actors.ts` et `i18n/copy-en.ts`.

## Méthode, module par module

1. Comparer les trois versions du fichier et garder la plus complète.
2. Ce qui diffère d'une View à l'autre passe dans `ViewConfig` ou devient un paramètre.
3. Déplacer le module dans `packages/core/src/`, avec ses tests.
4. Remplacer l'import dans chaque View, puis lancer `npm run check` de la View.
5. Un module à la fois, un commit par module.

## Ordre proposé

1. Modules purs, sans React ni Tauri : `filter`, `format`, `text`, `cluster`, `types`.
2. Données : `rss`, `feeds`, `wire`, `settings`, `reader-store`, `glossary`.
3. Tauri : `desktop`.
4. Interface : `i18n`, puis les composants.
5. ~~Déplacer les apps dans `apps/`~~ : **fait en avance**, dès la fin de la phase 1 (voir « Phase 2 » plus bas).

## Journal des modules migrés

### `lib/filter.ts` → `packages/core/src/filter.ts` (10 décembre 2026)

**Différences trouvées**

- CryptoView et GamingView : code identique, seul l'en-tête de copyright change.
- PluriView n'a pas d'acteurs. Il ne filtre pas par `settings.actor` et ne cherche pas dans les noms d'acteurs (ni `Story.actors`, ni `ReaderSettings.actor` dans ses types).
- CryptoView et GamingView résolvent le nom d'un acteur avec `actorById` (`lib/actors.ts`, propre à chaque app), avec repli sur l'identifiant.
- Aucune des trois View n'avait de test pour ce module.

**Choix faits**

- `actors` (article) et `actor` (réglages) sont **facultatifs** dans le cœur. Sans eux, on retrouve le comportement de PluriView.
- La résolution des noms d'acteurs devient un **paramètre** : `storyMatches(story, settings, { now?, actorName? })`. Chaque View passe son `actorById(id)?.name`. Sans résolveur, l'identifiant sert de nom. Ce n'est pas un champ de `ViewConfig` : ce sont des données, pas de la configuration.
- **Changement de signature** : `now` passe du troisième argument à `options.now`. Aucun appel actuel des View ne passe `now`, l'impact est nul.
- Le cœur ne dépend pas encore de `types.ts`. Il déclare des interfaces structurelles minimales, `FilterableStory` et `FilterSettings`, génériques sur la rubrique et la langue. Les `Story` et `ReaderSettings` des trois View y correspondent sans conversion (vérifié par le typage des tests). `selectStories` renvoie le type d'article d'origine.
- La rubrique « à la une » devient la constante `FRONT_PAGE_DESK = "une"`.
- `withinDays` (code identique dans les trois `format.ts`) est migré tout de suite dans `packages/core/src/format.ts`, avec ses tests, avec la constante `FUTURE_TOLERANCE_MS` (6 h). Le reste de `format.ts` suivra à son étape.

**Tests** : `packages/core/tests/filter.test.ts` (15 tests) ; `withinDays` dans `tests/format.test.ts`.

**Reste à faire dans chaque View (étape 4, plus tard)** : importer `selectStories` depuis `@viewkit/core`. CryptoView et GamingView passeront `{ actorName: (id) => actorById(id)?.name }`.

### `lib/format.ts` → `packages/core/src/format.ts` (10 décembre 2026)

**Différences trouvées**

- Identiques dans les trois : `formatMoment`, `formatEditionHeadline`, `formatDay`, `dayKey`, `withinDays`. Le fuseau `Europe/Brussels` est écrit en dur partout.
- `parseDate` existe seulement chez PluriView. Une date sans fuseau y est lue comme une heure de Bruxelles, et CET, CEST, MET, MEST sont reconnus. CryptoView et GamingView font un simple `Date.parse` dans `rss.ts`. Chez eux, une date sans fuseau est donc lue dans le fuseau de la machine, et CET n'est pas reconnu (défaut latent, à trancher à l'étape `rss`).
- `formatDate` existe seulement chez CryptoView (`sheets-view.tsx`).
- `languageLabel` : `toUpperCase()` chez PluriView, `switch` exhaustif FR/EN/DE chez CryptoView et GamingView. Le résultat est le même.
- `kindLabel` n'est qu'un relais vers `i18n.kindLabel`. Il n'est pas pur.
- `localeOf` (dans `i18n/index.ts`) diffère : fr-BE, en-GB, nl-BE chez PluriView ; fr-FR, en-US chez CryptoView et GamingView. Le rendu anglais diffère (« Tuesday 1 December » contre « Tuesday, December 1 », « 10:05 » contre « 10:05 AM »). Les tests d'édition de chaque View vérifient leur propre format.
- PluriView garde `formatDay` et `dayKey` sans s'en servir.

**Choix faits**

- Les fonctions d'affichage prennent une **locale BCP 47** (`"fr-BE"`, `"en-US"`…) au lieu de `UiLang`. `localeOf` reste dans chaque View jusqu'à l'étape i18n. Le « 1er » s'applique à toute locale qui commence par `fr`.
- **Le fuseau est un paramètre facultatif**, en dernier argument, avec `DEFAULT_TIME_ZONE = "Europe/Brussels"` par défaut. Pas de champ dans `ViewConfig` tant qu'aucune View n'en a besoin.
- `parseDate(raw, timeZone?)` est repris de PluriView et vaut pour toutes les View. `formatDate` est repris de CryptoView. `languageLabel` est générique (`toUpperCase()`).
- `kindLabel` **reste dans chaque View** jusqu'à l'étape i18n.
- Nouvelle constante `NO_DATE = "—"`, affichée à la place d'une date illisible.

**Tests** : `packages/core/tests/format.test.ts` (16 tests). Ils reprennent les 12 cas `parseDate` de PluriView et les tests d'édition des trois View, avec leurs locales. S'y ajoutent les passages heure d'été et heure d'hiver, le fuseau réglable, et `formatMoment`, `formatDay`, `formatDate`, `dayKey`, `languageLabel`.

**Reste à faire dans chaque View (étape 4, plus tard)**

- Remplacer `formatX(iso, ui)` par `formatX(iso, localeOf(ui))`, et faire de même pour `formatEditionHeadline`.
- PluriView : importer `parseDate` depuis `@viewkit/core`.
- CryptoView et GamingView : décider à l'étape `rss` si l'on passe à `parseDate`. Ce changement modifierait l'heure lue pour les flux sans fuseau.

### `lib/text.ts` → `packages/core/src/text.ts` (10 décembre 2026)

**Différences trouvées.** Les trois versions ont été exécutées sur les mêmes entrées.

- Identiques dans les trois : la table d'entités, `fnv1a`, `safeHttpUrl`, `canonicalUrl`, `normalizeTitle`, `productTokens`, `domainOf`, `jaccard`, `sharedCount`.
- `decodeEntities` : PluriView et GamingView **plantent** (RangeError) sur une entité hors Unicode (`&#1114112;`). CryptoView garde le texte tel quel.
- `cleanText` : PluriView et GamingView utilisent des expressions régulières, en **temps quadratique** (`"<a"` × 20 000 : environ 400 ms ; 1,4 million de `<` : plus de 3 minutes chez GamingView). CryptoView fait un parcours linéaire (`removeBlocks`, `stripTags`), mais il **perd du texte** : « si 3 < 4 et 5 > 2 » devient « si 3 2 ». PluriView, lui, n'ouvre une balise que devant une lettre.
- `clip` : CryptoView et GamingView coupent en unités UTF-16 et peuvent laisser un demi-emoji. PluriView coupe par caractère.
- Mots vides : base FR/EN dans les trois, plus le néerlandais, l'allemand et le luxembourgeois chez PluriView.
- `isGuide` : motif du jeu vidéo chez PluriView et GamingView, motif de la crypto chez CryptoView.
- Propres à PluriView : `titleAnchors`, `isCommonAnchor` et leur table d'alias belges, `brandOf`. Propres à CryptoView : `removeBlocks`, `stripTags`.

**Choix faits**

- `decodeEntities` : version de CryptoView, qui ne plante plus.
- `cleanText` et `stripTags` : **fusion** du parcours linéaire de CryptoView et de la règle de PluriView. Un `<` n'ouvre une balise que s'il est suivi d'une lettre, de `!` ou de `/` puis d'une lettre. Les tests des deux View passent. CryptoView et GamingView gardent désormais les comparaisons (« 3 < 4 et 5 > 2 »).
- `clip` : version de PluriView.
- **Mots vides : une base FR/EN dans le cœur, et des ajouts par View** (décision du mainteneur). `BASE_STOP_WORDS` est exporté. `titleTokens(value, extraStopWords?)` et `titleAnchors(title, { extraStopWords })` prennent les ajouts de la View. Le comportement actuel de chaque View est inchangé.
- `isGuide(title, category, pattern)` : le motif est fourni par la View. Il ira dans sa config à l'étape `rss`.
- `titleAnchors(title, { aliases? })` et `isCommonAnchor(anchor, aliases)` : l'algorithme est dans le cœur, la table d'alias belges reste dans PluriView. Sans table, aucun alias n'est appliqué.
- `brandOf`, `removeBlocks`, `stripTags` : repris tels quels et exportés.
- Doublon `"une"` retiré de la liste des mots vides (sans effet).

**Vérification** : les fonctions du cœur ont été comparées à chacune des trois versions sur un corpus de 17 titres et extraits. Il n'y a aucun écart. Seuls changent les cas corrigés ci-dessus, couverts par les tests.

**Tests** : `packages/core/tests/text.test.ts` (23 tests). Les données propres aux View (mots vides et alias de PluriView, motifs `isGuide`) sont copiées dans `tests/fixtures/view-text.ts`. Les tests reprennent ceux de `reader.test.ts` des trois View, plus le temps linéaire sur des entrées piégées, les URL, `brandOf` et les ancres sans table d'alias.

**Reste à faire dans chaque View (étape 4, plus tard)**

- PluriView : passer `PLURI_EXTRA_STOP_WORDS` à `titleTokens` et `titleAnchors`, ses alias à `titleAnchors` et `isCommonAnchor`, et son motif à `isGuide`. Ces trois données restent dans l'app.
- CryptoView et GamingView : passer leur motif à `isGuide`.
- Les trois : rien d'autre à changer pour les appels de `cleanText`, `clip`, `decodeEntities`, `fnv1a`, les URL et `jaccard`.

### `lib/cluster.ts` → `packages/core/src/cluster.ts` (10 décembre 2026)

**Différences trouvées**

- Mécanique identique dans les trois : dédoublonnage par URL, plus récent d'abord, fenêtre de 72 h, 8 articles au plus par sujet, mêmes seuils (Jaccard ≥ 0,45 et 2 mots communs, ou 4 mots communs), veto quand les produits diffèrent, mêmes règles pour l'article principal, le résumé, l'identifiant et le tri final.
- Fusion entre deux langues par les ancres : seulement chez PluriView.
- Fusion de repli : « même produit et 2 mots communs » chez PluriView ; « même produit, même acteur et 1 mot commun » chez CryptoView et GamingView.
- Sources indépendantes : minimum entre médias et marques de domaine chez PluriView ; médias distincts chez CryptoView ; domaines distincts chez GamingView. Chez GamingView, un même média qui publie des liens vers trois domaines devient donc « recoupé » et « important ». Chez CryptoView, Euractiv et Euractiv France comptent pour deux.
- Médias officiels : `officielle` chez PluriView, `officielle` et `laboratoire` ailleurs.
- Rubriques et catégorie : celles du flux, `world` en dernier, chez PluriView ; recalculées par `classify()` chez CryptoView et GamingView.
- `story.actors` : absent chez PluriView ; `matchActors()` sur titre et résumé chez CryptoView et GamingView.
- Date du sujet : couverture la plus récente chez PluriView ; date de l'article principal chez CryptoView et GamingView.

**Choix faits**

- Un seul `clusterItems(items, options)`. Les options couvrent ce qui est propre à chaque View : `extraStopWords`, `anchorAliases`, `crossLanguage`, `matchActors` (qui active aussi la règle de repli « même acteur »), `classify`, `trailingDesks`, `officialKinds` (par défaut `officielle` et `laboratoire`, sans effet chez PluriView).
- `story.actors` est toujours présent, vide sans `matchActors`.
- **Sources indépendantes : règle de PluriView pour toutes les View.** C'est le minimum entre médias distincts (noms comparés en minuscules, sans espaces autour) et marques de domaine distinctes. La fonction est exportée sous le nom `independentSources`. Elle remplace `outletCount`, que CryptoView utilise pour afficher « recoupé par N médias ».
- **Date du sujet : la couverture la plus récente, pour toutes les View** (décision du mainteneur). Un sujet repris remonte dans la liste.
- Une date illisible ne fait plus planter `buildStory` : avant, `Math.max` donnait `NaN` et `toISOString()` levait une exception chez PluriView.
- Constantes exportées : `CLUSTER_WINDOW_MS`, `MAX_ITEMS_PER_STORY`, `DEFAULT_OFFICIAL_KINDS`.

**Vérification.** Le cœur a été comparé aux vrais `clusterItems` des trois View, avec leurs vrais `matchActors` et `classify`, sur 300 tirages aléatoires par View (environ 2 600 sujets chacun).

- La composition des sujets est identique partout.
- PluriView : aucun écart.
- CryptoView et GamingView : seuls changent `publishedAt` et l'ordre des sujets (la nouvelle règle de date), ainsi que `verification` et `importance` (la nouvelle règle de sources indépendantes).

**Tests** : `packages/core/tests/cluster.test.ts` (22 tests). Ils reprennent les tests de regroupement des trois View, avec des versions réduites de `matchActors` et `classify`. S'y ajoutent les règles de repli, la limite de 8 articles, la fenêtre de 72 h, l'importance, le choix de l'article principal et du résumé, une date illisible et `independentSources`.

**Reste à faire dans chaque View (étape 4, plus tard)**

- PluriView : `clusterItems(items, { extraStopWords, anchorAliases, crossLanguage: true, trailingDesks: ["world"] })`.
- CryptoView et GamingView : `clusterItems(items, { matchActors, classify: (item) => classify(item.desk, item.category, `${item.title} ${item.summary}`) })`.
- CryptoView : remplacer `outletCount(story.sources)` par `independentSources(story.sources)` dans `story-bits.tsx`.
- CryptoView et GamingView : adapter les tests qui supposaient la date de l'article principal ou un recoupement par domaines. Aucun de leurs tests actuels ne le fait.

### `lib/types.ts` → `packages/core/src/types.ts` (10 décembre 2026)

**Différences trouvées**

- Vocabulaires propres à chaque View : `DeskId`, `FeedLanguage`, `OutletKind`, `UiLang`, `ViewId`.
- Identiques dans les trois : `ThemeId`, `CustomFeed`, `WireItem`, `StorySource`.
- `Story.actors` : absent chez PluriView.
- `FeedConfig` : CryptoView ajoute `filter`, `maxDays`, `stance` et `custom`.
- `SourceHealth` : CryptoView n'a pas `lastOk`, `newest` ni `custom`.
- `WirePayload` : CryptoView ajoute `analyses`.
- `ReaderSettings` : `updateEvery` chez PluriView et GamingView ; `actor` chez CryptoView et GamingView ; `coin` et `watch` chez CryptoView.
- `Stance` (CryptoView) et `UpdateEvery` (`lib/updates.ts`, PluriView et GamingView) sont propres à certaines View.

**Choix faits**

- **Le cœur contient ce que les trois View ont en commun. Chaque View ajoute le reste par intersection** (`FeedConfig<V> & { stance?: Stance }`). Deux exceptions viennent des modules déjà migrés : `Story.actors: string[]` est requis (`clusterItems` le remplit toujours) et `ReaderSettings.actor?` est facultatif (le filtre le lit).
- **`SourceHealth.lastOk`, `newest` et `custom` sont dans le cœur pour les trois View** (décision du mainteneur). CryptoView gagnera ce suivi des sources à l'étape `wire`.
- **Deux formes pour chaque type.**
  - `StoryOf<Desk, Lang, Kind>` : les paramètres sont séparés. Les fonctions du cœur s'appuient sur cette forme, qui laisse TypeScript déduire les types des View.
  - `Story<V>` : un raccourci sur le vocabulaire complet de la View (`ViewVocabulary` : `desk`, `language`, `kind`, `ui`, `view`).

  Les deux désignent exactement le même type. Un premier essai avec la seule forme `Story<V>` échouait : TypeScript compare ces types par leur paramètre, et un vocabulaire à 3 champs ne s'assignait pas à un vocabulaire à 5 champs.
- `ThemeId`, `ReadingDays` (3, 7 ou 14), `Follow` et la constante `FRONT_PAGE_DESK` passent dans `types.ts`. `filter.ts` réexporte `FRONT_PAGE_DESK`.
- `cluster.ts` : `ClusterItem`, `ClusterSource` et `ClusterStory` deviennent des alias de `WireItemOf`, `StorySourceOf` et `StoryOf`. `filter.ts` garde ses interfaces minimales (`FilterableStory`, `FilterSettings`), qui acceptent aussi les tableaux en lecture seule.
- Restent dans les View, pour être revus aux étapes `rss`, `feeds`, `wire` et `settings` : `updateEvery`, `coin`, `watch`, `stance`, `analyses`, `filter` et `maxDays`.

**Vérification.** `packages/core/tests/types.test.ts` reconstruit, à partir du cœur et des ajouts de chaque View, les types des trois View copiés dans `tests/fixtures/view-types.ts`. `tsc` vérifie l'égalité exacte, champ à champ. Seuls écarts admis, et documentés dans le test : `actors` en plus chez PluriView, et les trois champs de `SourceHealth` en plus chez CryptoView. Un test d'exécution enchaîne `clusterItems` et `selectStories` avec les types de CryptoView. J'ai aussi vérifié qu'une égalité fausse fait bien échouer `tsc`.

**Reste à faire dans chaque View (étape 4, plus tard).** Déclarer son vocabulaire, puis remplacer ses types par ceux du cœur, plus ses ajouts. Par exemple :

```ts
type Vocab = { desk: DeskId; language: FeedLanguage; kind: OutletKind; ui: UiLang; view: ViewId };
export type Story = core.Story<Vocab>;
export type ReaderSettings = core.ReaderSettings<Vocab> & { actor: string | null; coin: string; watch: string[] };
```

## Bilan de la phase 1 (10 décembre 2026)

Les cinq modules purs sont migrés : `filter`, `format`, `text`, `cluster` et `types`. Aucune View n'est encore branchée sur `@viewkit/core`.

## Phase 2 : les trois View dans le monorepo (10 décembre 2026)

**Décision du mainteneur : option a), le monorepo.** Options écartées : GitHub Packages privé (publication et montée de version dans trois dépôts à chaque changement du cœur), sous-module git, copie synchronisée.

**Ce qui a été fait**

- Les trois View sont importées par `git subtree add`, avec l'historique de leur branche `main`, dans `apps/pluriview`, `apps/cryptoview` et `apps/gamingview`. Les dossiers d'origine n'ont pas été modifiés.
- Restent dans les anciens dépôts, non importées : les autres branches (PluriView : `bourse-indices`, `liens-externes`, `pluriview-2`, `version-2.0.1` ; CryptoView : `feat/android`, `feat/sources-et-pros` ; GamingView : `ci/windows-a-la-demande`) et les fichiers non commités de CryptoView.
- Un seul `package-lock.json`, à la racine. Pas de dépendance nouvelle ; `@tauri-apps/plugin-opener` est aligné sur `2.7.3` chez CryptoView. Par rapport aux anciens lockfiles, seuls quatre paquets indirects passent à un correctif plus récent : `@rolldown/pluginutils`, `brace-expansion`, `flatted` et `minimatch`.
- `npm run check` à la racine vérifie le cœur puis chaque app (types, lint, tests). `npm run build` construit le front des trois apps.
- CI à la racine, dans `.github/workflows/` :
  - `ci-core.yml` : le cœur, quand `packages/` ou les dépendances changent ;
  - `ci-pluriview.yml`, `ci-cryptoview.yml`, `ci-gamingview.yml` : chaque app, quand ses fichiers, le cœur ou les dépendances changent. Chacune garde sa règle d'avant : PluriView sur les PR seulement, CryptoView et GamingView sur les PR et sur `main` ;
  - `windows.yml` : build Windows complet d'une app, lancé à la main, avec le choix de l'app.
- Les tests de CI des apps (`tests/ci.test.ts`, `tests/updates.test.ts`) lisent maintenant ces workflows racine.
- Releases inchangées : chaque app publie toujours depuis son dossier (`npm run release` dans `apps/<app>`) vers son dépôt public `*-Releases`.

**Reste à faire**

- Archiver sur GitHub les dépôts `PluriView`, `CryptoView` et `GamingView` (ils restent la référence des branches non importées).
- ~~Brancher chaque app sur `@viewkit/core`~~ : fait pour les cinq modules purs (voir ci-dessous).

## Étape 4 : les apps branchées sur les modules purs (10 décembre 2026)

Les trois apps dépendent de `@viewkit/core` (lien de workspace, version `0.1.0`), ajouté aux notices tierces de PluriView et GamingView. Un commit par module.

**Méthode.** Quand un module est appelé à beaucoup d'endroits, l'app garde un petit `lib/<module>.ts` qui délègue au cœur et ne contient que ses propres données ; les appels existants ne changent pas. Quand il n'est appelé qu'à un endroit, l'app appelle le cœur directement.

| Module | Dans les apps |
| --- | --- |
| `types` | `lib/types.ts` ne déclare que le vocabulaire (`Vocab`) et les ajouts de l'app. |
| `filter` | `lib/filter.ts` supprimé : `app-shell.tsx` appelle `selectStories` du cœur. CryptoView et GamingView passent `actorName`. |
| `format` | `lib/format.ts` passe de la langue de l'interface à la locale (`localeOf`) et délègue au cœur. `kindLabel`, inutilisé, est retiré (il reste dans `i18n`). |
| `text` | `lib/text.ts` réexporte le cœur et ajoute le motif des guides (les trois), les mots vides NL/DE/LB et les alias d'ancres (PluriView). |
| `cluster` | `lib/cluster.ts` passe à `clusterItems` les réglages de l'app. CryptoView affiche `independentSources` au lieu de `outletCount`. |

**Changements visibles, tous décidés en phase 1**

- Les trois : `cleanText` est linéaire. PluriView et GamingView ne plantent plus sur une entité hors Unicode, CryptoView ne perd plus le texte entre `<` et `>`.
- CryptoView et GamingView : la date d'un sujet est celle de l'article le plus récent, et le recoupement compte les sources indépendantes (médias et marques distincts). L'importance et l'ordre de certains sujets changent donc.
- CryptoView : le badge « recoupé » affiche le nombre de sources indépendantes.

**Correction du cœur.** `selectStories` et `storyMatches` déduisaient rubriques et langues des réglages. Avec `{ ...settings, desk: "une" }`, l'appel ne compilait pas. Ils les déduisent maintenant des articles, avec un test de typage pour ce cas.

**Vérification**

- `npm run check` (cœur : 81 tests ; PluriView : 85 ; CryptoView : 40 ; GamingView : 39) et `npm run build` passent.
- L'ancien code de chaque View (dossiers d'origine, intacts) et le nouveau ont été comparés :
  - `text` sur un même jeu de titres : identique, à part les corrections de `cleanText` ci-dessus ;
  - `cluster` sur environ 2 600 sujets tirés au hasard par app : composition identique, écarts limités à la date et au recoupement ci-dessus.
- Le serveur de développement de Vite sert bien les fichiers du cœur (situés hors du dossier de l'app).

**Reste à faire**

- Étape `wire` : CryptoView remplit `lastOk`, `newest` et `custom` de `SourceHealth` ; son type reprend alors celui du cœur, sans `Omit`.
- Étape `rss` : décider si CryptoView et GamingView lisent les dates avec `parseDate` (une date sans fuseau serait lue comme une heure de Bruxelles).
- Modules suivants, dans l'ordre : `rss`, `feeds`, `wire`, `settings`, `reader-store`, `glossary`, puis `desktop`, `i18n` et les composants.
