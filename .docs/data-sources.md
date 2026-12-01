# Data sources

Checked on 2026-11-30. Each source is checked again before v1.0.0: the endpoint, the rate limits, the terms and the attribution text.

| Source                       | What it gives                                          | Access                                       | Terms                                              |
| ---------------------------- | ------------------------------------------------------ | -------------------------------------------- | -------------------------------------------------- |
| OpenSky Network API          | Live aircraft positions                                | Free account for higher limits               | Non-commercial and research use only               |
| AeroDataBox API              | Schedules, departures, arrivals, delays, cancellations | Key, free tier; never exposed to the browser | Per its terms; cached to stay inside the free tier |
| OurAirports                  | Airports, runways, frequencies                         | Public CSV                                   | Public domain                                      |
| aviationweather.gov Data API | METAR and TAF weather reports                          | Public, no key                               | US government work, public domain                  |

Refresh: live (cached at the edge for a minute).

## Rules

- A source that needs a key is called only by a job or the Worker, never by the browser.
- Each job stays well inside the source's free limits and caches what it can.
- Each screen shows the source's attribution and the time of the last update.
