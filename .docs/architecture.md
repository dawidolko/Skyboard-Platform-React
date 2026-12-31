# Architecture

Every source is open and keyless. Scheduled Node jobs fetch them every three hours, validate each record and commit JSON snapshots into `data/`; the static React front end reads only those snapshots, so the browser never calls a third-party API and there is no server or Worker.

## Stack

- **Front end:** React 19 with Vite, TypeScript, TanStack Query
- **Map:** own SVG map from Natural Earth outlines (no tiles, no map library); the interactive part loads on click
- **Data jobs:** Node 24 scripts, scheduled GitHub Actions
- **Hosting:** GitHub Pages only
- **Prerender:** `vite build --ssr src/entry-prerender.tsx` builds a Node bundle into `dist-ssr/`; `scripts/postbuild.mjs` renders every route with its snapshots into the page's `#root`, so the static HTML carries the headings, text and links. In the browser `src/main.tsx` loads that page's code and snapshots first and then replaces the static markup with the same markup in one render (no hydration, so no mismatch warnings). Titles and descriptions come from `src/lib/metaText.ts` for both the build and the client.

## Installable app

- **Manifests:** `public/manifest.webmanifest` (Polish, `start_url` `/`) and `public/manifest-en.webmanifest` (English, `start_url` `/en/`), both with `id` and `scope` `/`, standalone display, the board-black theme colour and the 192, 512 and maskable 512 icons. `scripts/shell.mjs` links the manifest of the page's language in every prerendered page, and `src/lib/meta.ts` swaps the link on client navigation.
- **Service worker:** `public/sw.js`, hand-written. Pages, snapshots in `data/` and every other same-origin file are fetched network-first, so a reader always gets the latest deploy and data; the cached copy is used only offline, and an offline navigation without a cached copy falls back to the start page of its language. Files under `/assets/` with a content hash in the name are served cache-first. Cross-origin requests are never touched. The install step caches `/`, `/en/`, `public/pwa.js` and the support button. `.tools/scripts/stamp-sw.mjs` runs at the end of `npm run build`, stamps the commit SHA (a timestamp locally) into the cache name and strips the header comments of `sw.js` and `pwa.js`; an activated worker deletes older Skyboard caches.
- **Helper:** `public/pwa.js` registers the worker, shows an update notice (`.pwa-toast`, styled in `skyboard.css`, kept clear of the floating buttons) when a new deploy is waiting, and sets `<html data-pwa>` to `prompt` or `ios`, which shows the footer install button. The CSP's `'self'` already covers the worker, the manifest and the support button's stylesheet.

## Support placements

- Links live in `src/lib/support.ts` (GitHub Sponsors, Buy Coffee, Patronite while empty stays hidden).
- Footer: `src/components/SupportLinks.tsx`, a block with both links as equal ghost buttons (`data-support="sponsors"` and `"coffee"`).
- Header: `src/components/NavSupport.tsx`, a heart pill before the language link that opens a panel (Base UI popover) on mouse hover or a click; Escape and an outside click close it. From 900 to 1199 px it shows only the heart; below 900 px it hides and `MenuSupport` ends the menu drawer with both options.
- Support page: GitHub Sponsors and Buy Coffee cards.
- Floating button: `public/support/` is a byte-identical copy of the shared master (dawidolko profile repo, `shared/support`), excluded from Prettier and ESLint like `public/a11y/`, loaded next to the accessibility panel in the bottom-left corner. The footer keeps 8rem of bottom padding up to 1360 px so neither floating button covers its links.
- Phones: `public/float-tuck.js` (one file without dependencies, the same in the sibling apps) puts both buttons in the bottom-right corner below 640 px, moves them under the edge while the page is scrolled down and brings them back on scrolling up, at the top, at the end of the page and on keyboard focus. The update notice and the last line of the footer leave that corner free, and the menu drawer and the search dialog stand above the buttons.

## Interface components

- **Base UI** (`@base-ui/react`, MIT) gives the behaviour: focus, keyboard, ARIA and positioning. The look is ours, in `src/styles/skyboard.css`. Its inline `<style>` elements are off (`CSPProvider disableStyleElements` in `src/App.tsx`), because the CSP allows style attributes only.
- `src/components/ui/`: `SelectField` and `SwitchField`, the labelled controls of every filter.
- `AirportSearch` (autocomplete) stands in the hero and in `SearchDialog`, which every page opens from the header, with `/` or with Ctrl or Command and K. Ranking and accent folding live in `src/lib/search.ts`.
- `CategoryFilter` (toggle group), `CategoryHelp` (popover), `TrendTabs` (tabs), the FAQ of the home page (accordion with `hiddenUntilFound`, so the answers are in the prerendered HTML) and the menu in `Header` (drawer).
- Lists sort through `src/lib/sort.ts`, with `?sort=` and `?dir=` in the address; `SortHeader` on wide screens, `SortField` on phones.
