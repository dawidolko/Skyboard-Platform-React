# Changelog

## 0.2.0 (2026-12-01)

- Added public-domain data jobs for OurAirports (`scripts/fetch/airports.mjs`, 360 airports including 15 Polish scheduled airports with runways) and aviationweather.gov METAR (`scripts/fetch/weather.mjs`, 359 weather observations) with committed snapshots in `data/`.
- Implemented the Hono Cloudflare Worker (`worker/src/index.ts`) for AeroDataBox departures/arrivals and OpenSky Network aircraft positions with edge caching, per-IP rate limiting, CORS and clean `not_connected` responses when secrets are unset.
- Built the bilingual (PL/EN) React 19 + TanStack Query split-flap departures board UI with sticky airport selector sidebar, mobile menu drawer, dark/light themes, Airwise link, map + table alternative, flight pinning, back-to-top footer button, accessibility panel (`public/a11y/`), SEO assets (`robots.txt`, `sitemap.xml`, `llms.txt`, `og-image.svg`), and GitHub Sponsors / `PATRONITE_URL` wiring.
- Added quality gates (`check:secrets`, `typecheck`, `lint`, `format:check`, `test:unit`, `test:e2e` with Playwright + axe WCAG 2.2 AA, `verify`) and GitHub Actions workflows for Pages deploy and scheduled data refresh.

## 0.1.0 (2026-11-30)

- The plan: features, data sources with their terms, architecture, technology stack, design direction and roadmap.
- The repository structure, the domain (skyboard.dawidolko.pl) and the GitHub Sponsors button.
