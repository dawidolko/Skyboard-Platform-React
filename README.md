# Skyboard

> ✈️ **Flights, delays and airports live**

Skyboard is a departures board for every airport on one page. It shows the aircraft in the air right now, the departures and arrivals of an airport with their delays and cancellations, the weather at the field, and how punctual each route and airline has been. It is the sky half of a pair with Airwise, which watches the air on the ground.

![Status](https://img.shields.io/badge/status-planning-orange) ![Version](https://img.shields.io/badge/version-0.1.0-blue) ![React 19](https://img.shields.io/badge/React_19-2f3b52) ![Hono on Cloudflare Workers](https://img.shields.io/badge/Hono_on_Cloudflare_Workers-2f3b52) ![License](https://img.shields.io/badge/License-MIT-green)

**Status:** planning. This release (v0.1.0) holds the plan, the structure and the data sources; the application is built in the next releases. Planned address: [skyboard.dawidolko.pl](https://skyboard.dawidolko.pl).

---

## 🎯 Planned Features

- **Live map** of the aircraft around you or around an airport, with altitude and speed
- **Departures and arrivals boards** with delays, cancellations and gate changes, highlighted as they happen
- **Airport page**: runways, current weather (METAR and TAF), today's disruption level and the air quality nearby from Airwise
- **Punctuality**: how late a route or an airline has been over the last weeks
- **Follow a flight**: pin one flight and watch it from gate to gate

## 🌍 Poland First, Then Everywhere

The live map and the airport data are worldwide from the start. Polish airports get their own landing page, and every board works for any airport with schedule coverage.

## 📡 Data Sources

| Source                       | What it gives                                          | Access                                       | Terms                                              |
| ---------------------------- | ------------------------------------------------------ | -------------------------------------------- | -------------------------------------------------- |
| OpenSky Network API          | Live aircraft positions                                | Free account for higher limits               | Non-commercial and research use only               |
| AeroDataBox API              | Schedules, departures, arrivals, delays, cancellations | Key, free tier; never exposed to the browser | Per its terms; cached to stay inside the free tier |
| OurAirports                  | Airports, runways, frequencies                         | Public CSV                                   | Public domain                                      |
| aviationweather.gov Data API | METAR and TAF weather reports                          | Public, no key                               | US government work, public domain                  |

Data refresh: **live (cached at the edge for a minute)**. Every screen names its source and the time of the last update. The terms of each source are checked again before launch.

The jobs read these keys from the environment (GitHub Actions secrets and Worker secrets). Their names are in `.env.example`; no value is ever committed.

- `OPENSKY_CLIENT_ID`
- `OPENSKY_CLIENT_SECRET`
- `AERODATABOX_API_KEY`

## 🏗️ Architecture

The keyed sources sit behind a Cloudflare Worker that holds the keys as secrets, caches every answer and keeps the app inside each free tier. The React front end talks only to that Worker. Static airport data is built into `data/` by a scheduled job.

## 🛠️ Technology Stack

| Area      | Choice                                                         |
| --------- | -------------------------------------------------------------- |
| Front end | React 19 with Vite, TypeScript, TanStack Query                 |
| Edge API  | Hono on Cloudflare Workers (free plan), KV cache               |
| Map       | MapLibre GL                                                    |
| Data jobs | Node 24 scripts, scheduled GitHub Actions                      |
| Hosting   | GitHub Pages for the front end, Cloudflare Workers for the API |

## 🎨 Design

A split-flap departures board: monospaced amber letters on black that flip when a status changes, with a dark map behind it.

## 📁 Project Structure

```
Skyboard-Platform-React/
├── .docs/                 Architecture, data sources and roadmap notes
├── .github/FUNDING.yml    GitHub Sponsors button
├── data/                  Static reference snapshots (JSON), committed
├── docs/readme/           Banner and screenshots for this README
├── lang/                  pl.json and en.json, every visible string
├── public/                Static files served as they are
├── scripts/fetch/         Scheduled jobs that warm the cache and build snapshots
├── src/                   The front end
├── worker/                The edge API: proxy, cache and rate limits for the keyed sources
├── .env.example           Names of the keys (values live in the Worker's secrets)
├── AGENTS.md              Rules for coding agents working in this repository
├── CHANGELOG.md
├── CNAME                  skyboard.dawidolko.pl
└── LICENSE
```

## 🗺️ Roadmap

- [x] **v0.1.0**: plan, data sources, structure
- [ ] **v0.2.0**: data jobs and the first snapshots in `data/`
- [ ] **v0.3.0**: the main screens in Polish and English
- [ ] **v0.4.0**: accessibility pass, tests, SEO
- [ ] **v1.0.0**: public launch at [skyboard.dawidolko.pl](https://skyboard.dawidolko.pl)

## 🔗 Related Projects

- **[Airwise](https://airwise.dawidolko.pl)**: air quality where you are

## 💖 Support

Skyboard will be free, without ads and without tracking. If you want to help keep it running, you can support the work through [GitHub Sponsors](https://github.com/sponsors/dawidolko).

## 📄 License

MIT, see [LICENSE](LICENSE). The data belongs to its sources and is used under their terms listed above.

## 👨‍💻 Author

**Dawid Olko**: [dawidolko.pl](https://dawidolko.pl) · [GitHub](https://github.com/dawidolko)
