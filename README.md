<p align="center">
  <a href="https://skyboard.dawidolko.pl/"><img src="public/og-image.svg" alt="Skyboard — Flights, delays and airports live: split-flap departures board, OurAirports and METAR weather" width="100%"></a>
</p>

# Skyboard

> ✈️ **Flights, delays and airports live**

**Skyboard** is a split-flap departures board for Polish and major international airports. It combines public-domain airport and runway records from OurAirports (360 airports including all 15 scheduled Polish airports), live METAR weather observations from aviationweather.gov, a keyboard-accessible airport map, flight pinning, a direct link to Airwise, and a Hono Cloudflare Worker for live schedules and aircraft positions.

[![Deploy](https://github.com/dawidolko/Skyboard-Platform-React/actions/workflows/deploy.yml/badge.svg)](https://github.com/dawidolko/Skyboard-Platform-React/actions/workflows/deploy.yml)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-5-2f3b52)
![Hono Worker](https://img.shields.io/badge/Hono-Cloudflare%20Workers-2f3b52)
![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2-AA-16A34A)
![License](https://img.shields.io/badge/License-MIT-green)

**[Live site](https://skyboard.dawidolko.pl/)** · [Screenshots](#️-screenshots) · [Getting started](#-getting-started)

---

## 🎯 Features

- **Split-flap departures board**: obsidian-and-amber board design with a clear "API not connected yet" state before Worker deployment
- **Sticky airport selector sidebar**: instant search across 15 Polish scheduled airports and 345 major international hubs with live METAR flight category badges (`VFR`, `MVFR`, `IFR`)
- **Airport weather & runways**: real METAR observations (temperature, wind, QNH, raw report) and active runway lengths/surfaces
- **Airport map + accessible table**: geographic map paired with a full keyboard-accessible table
- **Follow a flight & Airwise link**: pin a flight callsign and jump directly to nearby air quality on Airwise
- **Bilingual & accessible**: Polish and English, dark and light themes, mobile navigation drawer, WCAG 2.2 AA verified with axe-core

---

## 🖼️ Screenshots

| Home page — dark theme                                         | Home page — light theme                                          |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| ![Skyboard home page in dark theme](docs/readme/home-dark.png) | ![Skyboard home page in light theme](docs/readme/home-light.png) |

---

## 📡 Data Sources

| Source                       | What it gives                                        | Access                     | Terms                                |
| ---------------------------- | ---------------------------------------------------- | -------------------------- | ------------------------------------ |
| OurAirports                  | Airports, runways, elevations, coordinates           | Public CSV                 | Public domain                        |
| aviationweather.gov Data API | Live METAR weather observations                      | Public, no key             | US government work, public domain    |
| OpenSky Network API          | Live aircraft positions (via Worker)                 | `OPENSKY_CLIENT_ID/SECRET` | Non-commercial and research use only |
| AeroDataBox API              | Departures, arrivals, delays, cancellations (Worker) | `AERODATABOX_API_KEY`      | Cached at edge inside free tier      |

---

## 🛠️ Getting Started

```bash
npm install
npm run fetch:all
npm run verify
npm run test:e2e
```

---

## 🔗 Related Projects

- **[Airwise](https://airwise.dawidolko.pl)**: air quality where you are

## 💖 Support

Skyboard is open-source, free, without ads and without tracking. If you want to help keep it running, you can support the work through [GitHub Sponsors](https://github.com/sponsors/dawidolko).

## 📄 License

MIT, see [LICENSE](LICENSE). Airport and weather data come from public-domain sources; live flight sources are subject to their respective terms.

## 👨‍💻 Author

**Dawid Olko**: [dawidolko.pl](https://dawidolko.pl) · [GitHub](https://github.com/dawidolko)
