# Changelog

## 1.1.1 (2027-01-01)

- On phones the support and accessibility buttons stand in the right corner, where lines of text end, instead of on the left, where every line begins. They slide away while the page is scrolled down and come back on scrolling up, at the top, at the end and on keyboard focus. The notice about a new version and the last line of the footer leave that corner free, and the footer is shorter.
- On a narrow phone a long city name, such as Kristiansand (Kjevik), breaks inside its weather tile instead of widening the page.
- The open menu and the search window stand above these buttons, which used to lie on top of them.
- Support has two choices, GitHub Sponsors and Buy Coffee. The empty place kept for a Patronite link is gone, together with its texts.

## 1.1.0 (2026-12-30)

The interface stands on a component library, Base UI, and every list is easier to search, filter and sort.

- Search with suggestions: type a code, a city or a name, with or without Polish letters, and pick the airport with its country and flight category. The same search opens on every page from the header, with the `/` key or Ctrl and K.
- Airports: filters by country and by flight category with the number of airports in each, a button that clears them, and columns that sort by code, city, country, temperature, wind and category. On a phone the order is a select.
- The meaning of VFR, MVFR, IFR and LIFR opens beside every category header, without leaving the page.
- Home: all fifteen Polish airports are on the screen as tiles instead of a strip to scroll, the categories lead to the filtered list, the trend is one wide chart with two tabs, and "How it works" stands beside the state of the sources. The page is shorter.
- An arrow shows which way the wind blows.
- Phone menu: a drawer from the right that closes with a swipe, Escape or a tap beside it.
- Selects, switches, tabs, questions and the support panel share one look, one height and full keyboard use. Questions and answers can be found with the browser's page search.
- On a phone the METAR table folds into cards instead of scrolling sideways.

## 1.0.2 (2026-12-26)

New pictures for shared links.

- Shared links have a new picture: the page itself above a band with the logo, the name and the address.

## 1.0.1 (2026-12-25)

Small fixes.

- The update notice fits a phone: the words and the close button on one row, "Refresh" over the full width below, so nothing runs out of the box at 320 px.
- The support button hides while the accessibility panel is open, so the two no longer stand on each other.

## 1.0.0 (2026-12-07)

- Support: the footer has a support block with GitHub Sponsors and Buy Coffee as two equal buttons, the header has a heart "Support" pill (heart only from 900 to 1199 px) that opens a small panel with both options, the menu drawer ends with the same two options, the support page adds a Buy Coffee card, the shared floating support button sits above the accessibility button, and `.github/FUNDING.yml` lists both links.
- Installable app: per-language web app manifests (`manifest.webmanifest` in Polish replaces `site.webmanifest`, `manifest-en.webmanifest` for `/en/`) with a maskable icon, a hand-written service worker (pages and data network-first, hashed `/assets/` files cache-first, a cache name stamped with the build version), an update notice and a footer "Install app" button shown only when the browser offers installation.
- The footer keeps 8rem of room at the bottom up to 1360 px so the floating buttons never cover its links. The header already stayed on one line at every width; the pill keeps it so.
- The footer column with the source code link is now called "Project", since GitHub Sponsors moved into the support block.

- Every page is prerendered at build time: the static HTML carries the page's headings, text, tables and links, and the browser swaps in the live page with the same markup once its code and snapshots load, so search engines and slow phones see the content before the script runs.
- Search: page titles of 50 to 60 characters with the brand at the end and descriptions of 140 to 160 ending with what to do next, in both languages; airport pages use the Polish airport name in Polish and pick the wording that fits the name.
- Structured data: the BreadcrumbList now follows the visible trail (Home, Airports, the airport), the home page adds the author and its visible FAQ, and the JSON-LD escapes `<`, `>`, `&` and the line separators so no data value can close its script tag.
- `tests/seo.spec.mjs` checks titles, descriptions, the prerendered h1, canonicals, Open Graph tags and JSON-LD on every sitemap page and runs in `npm run verify`.
- Inner pages: the "On this page" sidebar becomes a sticky strip of terminal signs under the page header, the current section lit in sign yellow, so boards, tables and charts get the full width.
- Filter forms lay their fields on a grid that fills the panel, with the button on the field line.
- Home: the flight-category card fills its row, each category on a 44 px line like the list beside it.
- The weather page list keeps its code, country and category in three steady columns.
- The theme toggle no longer turns its border yellow in the dark theme; header controls share one border.

### 2026-12-03

- Keyless: the Cloudflare Worker and its keys are gone. Aircraft over Poland come from one anonymous OpenSky snapshot per refresh, TAF forecasts for Polish airports are decoded into plain words, and Polish airport and city names come from Wikidata.
- Departure-hall identity: Barlow Semi Condensed headings in the manner of terminal signs, a sign-yellow accent, departure-board tables in board black in both themes, flight-strip airport cards with a band per flight category, square flap tags for categories.
- Controls: one 44 px height and 3 px radius for inputs, selects, buttons, pagination and the header group; selects have their own chevron with room to spare, labels sit above fields, placeholders are shorter, focus rings use the accent, dark and light set `color-scheme`, numbers use tabular figures and units stay on the number's line.

## 1.0.0-rc.1 (2026-12-02)

- Review of the 0.2.0 build: the Worker never sent the OpenSky credentials (it called the API anonymously) and accepted any numeric bounds; it now uses the OAuth2 client flow, validates and caps the bounds, bounds its caches and rate-limit map, sets security headers and has a hardening test suite. The Open Graph image was an SVG (not rendered by social networks) and is now a 1200x630 PNG. The page had no routes, no CSP and only `?lang=` for languages.
- Photographic hero (CC0 photograph) with a split-flap board and four live stat tiles, conditions, a 24 hour Polish trend, a map preview, how it works, source status, audience, FAQ and a closing section.
- Pages with English slugs in both languages (`/airports/`, `/weather/`, `/map/`, `/board/`, `/sources/`, `/support/`, `/accessibility/`, `/airports/<icao>/`), redirects from Polish slugs, per-page SEO shells, sitemap with hreflang pairs and JSON-LD.
- Section sidebar with scroll-spy, pagination with URL state, sortable METAR table, charts with table alternatives, map with a click-to-load interactive view and visible 44 px controls, reveal and flip animations that respect reduced motion.
- Data jobs validate every record, fetch a 24 hour METAR history for Polish airports and write `data/summary.json` and `data/trend.json`; the refresh runs every three hours and triggers the deploy.
- A strict Content-Security-Policy, referrer policy and an e2e suite (axe on every page, languages and themes, overflow from 320 px, drawer, map, pagination, redirects, crawl).

## 0.2.0 (2026-12-01)

- Added public-domain data jobs for OurAirports (`scripts/fetch/airports.mjs`, 360 airports including 15 Polish scheduled airports with runways) and aviationweather.gov METAR (`scripts/fetch/weather.mjs`, 359 weather observations) with committed snapshots in `data/`.
- Implemented the Hono Cloudflare Worker (`worker/src/index.ts`) for AeroDataBox departures/arrivals and OpenSky Network aircraft positions with edge caching, per-IP rate limiting, CORS and clean `not_connected` responses when secrets are unset.
- Built the bilingual (PL/EN) React 19 + TanStack Query split-flap departures board UI with sticky airport selector sidebar, mobile menu drawer, dark/light themes, Airwise link, map + table alternative, flight pinning, back-to-top footer button, accessibility panel (`public/a11y/`), SEO assets (`robots.txt`, `sitemap.xml`, `llms.txt`, `og-image.svg`), and GitHub Sponsors / `PATRONITE_URL` wiring.
- Added quality gates (`check:secrets`, `typecheck`, `lint`, `format:check`, `test:unit`, `test:e2e` with Playwright + axe WCAG 2.2 AA, `verify`) and GitHub Actions workflows for Pages deploy and scheduled data refresh.

## 0.1.0 (2026-11-30)

- The plan: features, data sources with their terms, architecture, technology stack, design direction and roadmap.
- The repository structure, the domain (skyboard.dawidolko.pl) and the GitHub Sponsors button.
