<p align="center">
  <a href="https://skyboard.dawidolko.pl/"><img src="docs/readme/banner.webp" alt="Skyboard: current METAR airport weather, runways and a map of airports in Poland and Europe" width="100%"></a>
</p>

# Skyboard

> **What is it like at the airport right now?** Current METAR weather, runways and a map of about 380 airports in Poland and Europe, with the source and time of every number.

[![Deploy](https://github.com/dawidolko/Skyboard-Platform-React/actions/workflows/deploy.yml/badge.svg)](https://github.com/dawidolko/Skyboard-Platform-React/actions/workflows/deploy.yml)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![Base UI](https://img.shields.io/badge/Base%20UI-1-2f3b52)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-5-2f3b52)
![No API keys](https://img.shields.io/badge/API%20keys-none-16A34A)
![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2-AA-16A34A)
![License](https://img.shields.io/badge/License-MIT-green)

**[Live site](https://skyboard.dawidolko.pl/)** · [Screenshots](#screenshots) · [Getting started](#getting-started)

## Features

- **Photographic hero with live widgets**: a split-flap board of the main Polish airports, four stat tiles (airports with a report, restricted conditions, mean temperature with a 24 hour sparkline, strongest wind), each with its date
- **Search with suggestions**: in the hero and, on every page, behind the header button, the `/` key or Ctrl and K; codes, cities and names, with or without Polish letters
- **Airports**: filters by country and flight category, sortable columns and pagination with the state in the URL; an airport page with codes, position, runways, the latest METAR, a 24 hour temperature chart, the TAF in plain words and the ten nearest airports
- **METAR weather**: flight categories (VFR, MVFR, IFR, LIFR) explained, a 24 hour Polish trend, the airports under restricted conditions and a sortable, filterable METAR table
- **Map**: country outlines (Natural Earth) with a marker shape per flight category, a static preview that loads the interactive map on click, 44 px zoom, reset and fullscreen controls, a selected-airport panel and a table alternative
- **Board**: a departure-board table of every Polish airport, conditions at a chosen airport, its TAF decoded into plain words and the aircraft over Poland from the latest OpenSky snapshot, with a followed callsign
- **Sections and motion**: a sticky strip of section signs with scroll-spy on every inner page, section reveals, count-up tiles and split-flap rows, all off under `prefers-reduced-motion`
- **Bilingual and accessible**: Polish at `/` and English at `/en/` with the same English slugs, redirects from old Polish slugs, dark and light themes, WCAG 2.2 AA verified with axe-core

## Screenshots

| Home, dark                                                         | Home, light                                                               |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| ![Skyboard home page in dark theme](docs/readme/home-dark.png)     | ![Skyboard home page in light theme](docs/readme/home-light.png)          |
| **Map, dark**                                                      | **Airport page, light**                                                   |
| ![Skyboard map page in dark theme](docs/readme/map-dark.png)       | ![Skyboard airport page in light theme](docs/readme/airport-light.png)    |
| **Home on a phone, dark**                                          | **Weather on a phone, light**                                             |
| ![Skyboard home page on a phone](docs/readme/home-mobile-dark.png) | ![Skyboard weather page on a phone](docs/readme/weather-mobile-light.png) |

## Technology Stack

React 19, Vite, TypeScript, TanStack Query, [Base UI](https://base-ui.com) components (MIT), a small History API router, self-hosted Barlow Semi Condensed and IBM Plex fonts, Vitest, Playwright with axe-core, Node 24 data jobs and GitHub Actions. No tracking, no third-party scripts.

## Getting Started

```bash
. ~/.nvm/nvm.sh && nvm use 24
npm install
npm run fetch:all   # OurAirports, METAR, TAF, OpenSky and Wikidata snapshots into data/
npm run dev
npm run verify      # secrets, types, lint, format, unit tests, build
npm run test:e2e    # axe, overflow, drawer, map, pagination, redirects, crawl
```

## Data Sources

| Source                       | What it gives                                   | Access                | Terms                                |
| ---------------------------- | ----------------------------------------------- | --------------------- | ------------------------------------ |
| OurAirports                  | Airports, runways, elevations, coordinates      | Public CSV            | Public domain                        |
| aviationweather.gov Data API | METAR reports, flight category, 24 hour history | Public, no key        | US government work, public domain    |
| Natural Earth                | Country outlines on the map                     | Public download       | Public domain                        |
| aviationweather.gov TAF      | Terminal forecasts for Polish airports          | Public, no key        | US government work, public domain    |
| OpenSky Network REST API     | Aircraft over Poland, one snapshot per run      | Anonymous, no key     | Non-commercial and research use only |
| Wikidata                     | Polish airport and city names                   | Public SPARQL, no key | CC0                                  |

A scheduled workflow refreshes the snapshots every three hours and triggers a deploy. A snapshot older than nine hours is labelled as stale in the UI. Every upstream record is validated; a changed shape fails the job.

OpenSky is for non-commercial use only. Skyboard has no ads and no paid features, and its support links are for voluntary support of the open-source work, not a fee for OpenSky data. The Sources page says so.

## Accessibility

WCAG 2.2 AA is the target. Axe runs on every main page in both languages and themes, there is no horizontal scroll from 320 px, maps and charts have table alternatives, and motion stops with `prefers-reduced-motion`. The reader panel in `public/a11y/` is a convenience and is not claimed to make the site compliant.

## Testing

`npm run test:unit` (CSV parser, METAR and TAF decoding, i18n parity and usage, routes) and `npm run test:e2e` (built site in headless Chromium).

## Project Structure

```
src/          React app: pages/, components/, hooks/, lib/, styles/
scripts/      fetch/ data jobs, build/ one-off image, geometry and brand scripts, postbuild.mjs
data/         committed JSON snapshots
lang/         pl.json and en.json
.docs/        architecture, data sources, roadmap, TODO
```

## Deployment

GitHub Pages from `.github/workflows/deploy.yml` (quality gates, then publish) at https://skyboard.dawidolko.pl. No server, no Worker and no API keys: every source is open.

## Support

Skyboard is open source, free, without ads and without tracking. You can support it through [GitHub Sponsors](https://github.com/sponsors/dawidolko) (monthly or one-time) or [Buy Coffee](https://buycoffee.to/dawidolko) (one-time, BLIK or card).

## License

[MIT](LICENSE) © [Dawid Olko](https://dawidolko.pl). Hero and closing photographs by Gary Houston, CC0 (Wikimedia Commons); credits on the Sources page.

## Author

**Dawid Olko**, Fullstack / AI Developer

[Website](https://dawidolko.pl) · [Portfolio](https://olkodawid.dawidolko.pl) · [CV](https://cv.dawidolko.pl) · [LinkedIn](https://www.linkedin.com/in/dawidolko/) · [GitHub](https://github.com/dawidolko)
