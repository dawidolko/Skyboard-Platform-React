# Data sources

Checked on 2026-11-30. Each source is checked again before v1.0.0: the endpoint, the rate limits, the terms and the attribution text.

| Source                       | What it gives                                          | Access                                       | Terms                                              |
| ---------------------------- | ------------------------------------------------------ | -------------------------------------------- | -------------------------------------------------- |
| OpenSky Network API          | Live aircraft positions                                | Free account for higher limits               | Non-commercial and research use only               |
| AeroDataBox API              | Schedules, departures, arrivals, delays, cancellations | Key, free tier; never exposed to the browser | Per its terms; cached to stay inside the free tier |
| Natural Earth                | Country outlines (map geometry, built once)            | Public download                              | Public domain                                      |
| OurAirports                  | Airports, runways, frequencies                         | Public CSV                                   | Public domain                                      |
| aviationweather.gov Data API | METAR and TAF weather reports                          | Public, no key                               | US government work, public domain                  |

Refresh: live (cached at the edge for a minute).

## Rules

- A source that needs a key is called only by a job or the Worker, never by the browser.
- Each job stays well inside the source's free limits and caches what it can.
- Each screen shows the source's attribution and the time of the last update.

## Status (2026-12-02)

- **OurAirports:** connected, about 387 airports (Poland, European large airports and four world hubs), validated per record.
- **aviationweather.gov:** connected, latest METAR per airport plus 24 hours of history for Polish airports (`data/trend.json`), summary in `data/summary.json`. No CORS, so the browser reads the committed snapshot; the Worker also offers `/api/metar/:icao`.
- **AeroDataBox, OpenSky:** not connected; they need keys and the deployed Worker. OpenSky is called with an OAuth2 client and stays inside its non-commercial terms; the Sources page states this.
- Refresh: every three hours; a snapshot older than nine hours is labelled stale.
