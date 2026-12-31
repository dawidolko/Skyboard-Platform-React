# Skyboard: TODO

Work list for any coding agent or person. Read `AGENTS.md`, the README, [architecture](architecture.md), [data sources](data-sources.md) and [roadmap](roadmap.md) first. Tick a task only after its check passes.

## State (2026-12-31)

Version 1.1.0, live at https://skyboard.dawidolko.pl. OurAirports, METAR and TAF of aviationweather.gov, the anonymous OpenSky snapshot and Wikidata names, all without a key, refreshed every three hours with a deploy after each change.

Ideas: wind rose per runway, history of categories per airport once the snapshots have accumulated.

Progress: 76% (13 of 17 tasks of this list are done, each counts as one).

## Who can take what

| Who                              | Open tasks | Start with                                                                 |
| -------------------------------- | ---------- | -------------------------------------------------------------------------- |
| An agent alone                   | 3          | Floating buttons on phones (1.1.1).<br>Terms of the sources.<br>npm audit. |
| An agent, then a person reads it | 0          | nothing                                                                    |
| Any person                       | 0          | nothing                                                                    |
| The owner                        | 1          | Patronite.                                                                 |
| The lawyer                       | 0          | nothing                                                                    |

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
- [ ] **Patronite.** The owner gives the profile address, or decides that GitHub Sponsors and Buy Coffee are enough. Then set `PATRONITE_URL` in `src/lib/support.ts` and add the `custom:` entry to `.github/FUNDING.yml`, or remove the constant. Who: person (the owner).

### 4. Publication

- [x] **Deploy workflow.** GitHub Pages behind the quality gates; the build output contains `CNAME`. A scheduled workflow refreshes the data.
- [x] **Go live.** Pages with the workflow source, custom domain `skyboard.dawidolko.pl`, HTTPS enforced, the live site checked.
- [x] **README** in the ZbudujKompa shape with a banner and real screenshots; `.docs/` and `CHANGELOG.md` up to date.
- [x] **Release.** Version bump, tag and GitHub release with user-facing notes.

### Found on 2026-12-31

- [ ] **Floating buttons on phones (1.1.1).** The branch `fix/float-buttons` (commit `7b6dd3a`, marked as work in progress) puts them in the right corner and slides them away; it has its test and no pull request. Run the gates, look at a phone width, merge. Who: agent.
- [ ] **Terms of the sources.** `.docs/data-sources.md` asks for a new check of endpoints, limits, terms and attribution before v1.0.0, and 1.1.0 is out; the last one is from 2026-11-30. Who: agent.
- [ ] **npm audit.** On 2026-12-31 it reports high or critical advisories in vitest, tinypool, ws and js-yaml. They belong to the build and test tools; `npm audit --omit=dev` is clean. Who: agent.
