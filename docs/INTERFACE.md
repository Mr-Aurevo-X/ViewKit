# VoidGlow "airy" interface

The three View apps share the same window chrome. Visual reference: Plurivue `d99c7dd` (1.2.7). Each app keeps the frame, title bar, tabs, cards and pills, with its own views.

Kit reference: `02_Shared_Infrastructure/UI-proprietaire/variants/void-glow-airy/` (kit commit `185ccdf`). It is **not** imported: each app keeps its own `src/styles.css`. Any fix to the common part (title bar, glow border, tabs, `window-max`) must be reported so it can be carried over to the variant.

## Window

`src-tauri/tauri.conf.json`: `decorations: false`, `transparent: true`, `shadow: true`.

Permissions in `src-tauri/capabilities/default.json`: minimize, maximize, close, drag, double-click (`internal-toggle-maximize`), maximized state.

`src/components/title-bar.tsx`: logo, name, active view, MIN / MAX / CLOSE buttons. No MX logo. The `data-tauri-drag-region` area drags the window and a double-click maximizes it. Logo per app:

- PluriView: `/favicon.svg` (Plurivue icon).
- CryptoView and GamingView: `/favicon.png` (copy of `src-tauri/icons/32x32.png`).

The glow border is `.void-frame` in `app-shell.tsx`. It sits on the edges (`inset: 0`), 1.5 px, 14 px radius, gradient from `#e03545` to `#6a9bb8`. It disappears when `html` has the `window-max` class, and on the `clair` and `journal` themes. The document does not scroll: `html` is `overflow: hidden` and `.app` scrolls. In the dark theme, `.app` has a transparent 3 px right border so the scrollbar stays inside the glow border.

## Chrome

Local fonts, OFL license, in `src/assets/fonts`: Outfit 400 and 600, JetBrains Mono 400. The Journal theme keeps its serif.

Visible tabs and the More menu:

| App | Visible tabs | More menu |
|-----|--------------|-----------|
| PluriView | Journal, Markets | Following, Glossary, Charter, Settings |
| CryptoView | Journal, Prices, Coins, Pros | Week, Actors, Following, Glossary, Charter, Settings |
| GamingView | Journal, Week, Actors, Prices | Following, Glossary, Charter, Settings |

In CryptoView, Prices, Coins and Pros use the full width (`.shell.solo`), without desk columns. In PluriView, the version number is in the main heading ("PluriView v2.0.6", class `.app-version`). The active tab is underlined in red, with rounded ends.

The Tools menu, on the journal, holds the day window and the essential mode. Source languages stay in Settings.

The page title comes from `formatEditionHeadline` (`src/lib/format.ts`). In French, the first of the month is written "1er".

The left column only shows desks and sections that have stories, plus "All sections".

A card shows at most two pills (cross-checked in green, single source in orange, section in grey) and a Follow button. Details, sources and method are on the story page. The "Written on" date is in JetBrains Mono. The first card has a red border, like a card with keyboard focus.

## Do not break

The Light and Journal themes stay opaque, without the glow border. Market data, on-demand translation and the feed cache do not depend on this chrome. In CryptoView, a rise is green (`--up`) and a fall is red (`--down`).
