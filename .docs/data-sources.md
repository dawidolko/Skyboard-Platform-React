# Data sources

Checked on 2026-11-30. Each source is checked again before v1.0.0: the endpoint, the rate limits, the terms and the attribution text.

| Source                       | What it gives                                    | Access                               | Terms                                |
| ---------------------------- | ------------------------------------------------ | ------------------------------------ | ------------------------------------ |
| OurAirports                  | Airports, runways                                | Public CSV, no key                   | Public domain                        |
| aviationweather.gov Data API | METAR and TAF weather reports                    | Public, no key                       | US government work, public domain    |
| OpenSky Network REST API     | Aircraft over Poland (one state-vector snapshot) | Anonymous access, no account, no key | Non-commercial and research use only |
| Wikidata                     | Polish airport and city names                    | Public SPARQL endpoint, no key       | CC0                                  |
| Natural Earth                | Country outlines (map geometry, built once)      | Public download                      | Public domain                        |

Refresh: every three hours by the scheduled job; the browser reads only the committed snapshots.

## Rules

- No source needs a key; nothing keyed is called by a job or by the browser.
- Each job stays well inside the source's free limits (OpenSky: one anonymous request per run) and keeps the previous file when a source cannot be reached.
- Each screen shows the source's attribution and the time of the last update.

## Status (2026-12-03)

- **OurAirports:** connected, about 387 airports (Poland, European large airports and four world hubs), validated per record.
- **aviationweather.gov:** connected, latest METAR per airport, 24 hours of history for Polish airports (`data/trend.json`), TAF for Polish airports (`data/taf.json`), summary in `data/summary.json`.
- **OpenSky Network:** connected anonymously, one snapshot of the aircraft over Poland per run (`data/aircraft.json`), stated as non-commercial use on the Sources page.
- **Wikidata:** Polish names of airports and cities (`data/names-pl.json`).
- Scheduled departures and delays (AeroDataBox) are not used: they need a key, and the app stays keyless.
- Refresh: every three hours; a snapshot older than nine hours is labelled stale.
