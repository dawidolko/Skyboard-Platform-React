# Skyboard: TODO

Work list for any coding agent or person. Read `AGENTS.md`, the README, [architecture](architecture.md), [data sources](data-sources.md) and [roadmap](roadmap.md) first. Tick a task only after its check passes.

## State (2026-12-02)

v1.0.0-rc.1: routed bilingual site with English slugs, photographic hero with live METAR widgets, section sidebar with scroll-spy, pagination, map with click-to-load interactive view, charts with table alternatives, validated data jobs refreshed every three hours with a deploy trigger, keyless sources only (2026-12-03: the Worker was removed; OpenSky anonymous snapshot, TAF and Wikidata names added). Departure-board identity: Barlow Semi Condensed signs, board-black tables, flight-strip cards, 44 px controls. Live on `https://skyboard.dawidolko.pl`.

Waiting for the owner: `PATRONITE_URL`, then the `custom:` entry in `.github/FUNDING.yml`. No keys are needed.

Ideas: TAF forecasts for Polish airports, wind rose per runway, history of categories per airport once the snapshots have accumulated.

## Rules

- Code, docs and commit messages in English, Conventional Commits, no `Co-Authored-By` or "generated with" trailers.
- One multi-line header comment at the top of each source file, no comments inside function bodies.
- Every visible string in `lang/pl.json` and `lang/en.json`, same keys.
- Only real data from the sources in [data sources](data-sources.md). Keyless sources only. Never commit or print a key.
- No new paid service, no account creation. Stage files by name, never force push, never skip a hook or weaken a test.
- One agent per repository at a time.

## References

- Structure, quality gates, deploy workflow, README shape: the public repository `dawidolko/ZbudujKompa`.
- Accessibility panel: `public/a11y/` (the same copy as in `dawidolko/CVForge-Platform`). Never claim it makes a site WCAG compliant.

## Tasks

### 1. Application

- [x] **Airport data** job from OurAirports and the aviationweather.gov weather source.
- [x] **Keyless data** (2026-12-03): OpenSky anonymous snapshot, TAF, Wikidata names; the Worker and its keys were dropped.
- [x] **Screens:** live map, board of Polish airports with TAF and aircraft over Poland, airport page with a link to Airwise, followed callsign.

### 2. Quality

- [x] **Scripts.** `check:secrets`, `typecheck`, `lint`, `format:check`, `test`, `build` and `verify` all exist and pass.
- [x] **Tests.** Unit tests of the data jobs and Playwright tests of the main flows and both themes.
- [x] **Accessibility, WCAG 2.2 AA.** Landmarks, one h1, skip link, visible focus, full keyboard use (a table alternative for every map and chart), contrast, reduced motion, form labels, 360 px layout. An axe test passes on the main pages.
- [x] **SEO.** Title, description, canonical, hreflang PL and EN, Open Graph and Twitter image (1200 x 630), JSON-LD, `robots.txt`, `sitemap.xml`, `llms.txt`; prerendered pages, visible breadcrumbs as BreadcrumbList, FAQPage and Person on the home page, escaped JSON-LD, all checked by `tests/seo.spec.mjs`.
- [x] **Design.** Matches the Design section of the README, differs from the other apps, light and dark, reviewed on screenshots.

### 3. Support

- [x] **GitHub Sponsors** link in the footer and in a Support section, PL and EN.
- [ ] **Patronite.** Read from one `PATRONITE_URL` constant, hidden while empty. The owner gives the address; then add the `custom:` entry to `.github/FUNDING.yml`.

### 4. Publication

- [x] **Deploy workflow.** GitHub Pages behind the quality gates; the build output contains `CNAME`. A scheduled workflow refreshes the data.
- [x] **Go live.** Pages with the workflow source, custom domain `skyboard.dawidolko.pl`, HTTPS enforced, the live site checked.
- [x] **README** in the ZbudujKompa shape with a banner and real screenshots; `.docs/` and `CHANGELOG.md` up to date.
- [x] **Release.** Version bump, tag and GitHub release with user-facing notes.
