/*
 * Fetches public-domain OurAirports airport and runway CSV datasets and writes a compact
 * snapshot of Polish scheduled airports and major European/world hubs into data/airports.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertShape, parseCsv } from './lib/csv.mjs';
import { validateAirport } from './lib/validate.mjs';

const AIRPORTS_URL = 'https://davidmegginson.github.io/ourairports-data/airports.csv';
const RUNWAYS_URL = 'https://davidmegginson.github.io/ourairports-data/runways.csv';
const USER_AGENT = 'Skyboard/1.0 (+https://github.com/dawidolko/Skyboard-Platform-React)';
const CITY_OVERRIDES = { EPKK: 'Kraków' };
const WORLD_HUB_COUNTRIES = new Set(['US', 'AE', 'JP', 'SG']);

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    throw new Error(`OurAirports ${response.status} for ${url}`);
  }
  return response.text();
}

function ftToMeters(raw) {
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 0.3048) : null;
}

async function main() {
  const [airportsCsv, runwaysCsv] = await Promise.all([
    fetchText(AIRPORTS_URL),
    fetchText(RUNWAYS_URL),
  ]);

  const rawAirports = parseCsv(airportsCsv);
  const rawRunways = parseCsv(runwaysCsv);
  assertShape(rawAirports.length > 1000, 'airports.csv returned unexpectedly few rows');
  assertShape(rawRunways.length > 1000, 'runways.csv returned unexpectedly few rows');

  const selected = rawAirports.filter((row) => {
    const icao = row.icao_code || row.ident;
    if (!icao || !/^[A-Z]{4}$/.test(icao)) return false;
    if (!row.iata_code || !/^[A-Z]{3}$/.test(row.iata_code)) return false;
    if (row.scheduled_service !== 'yes') return false;
    if (row.iso_country === 'PL') return true;
    if (row.type !== 'large_airport') return false;
    return row.continent === 'EU' || WORLD_HUB_COUNTRIES.has(row.iso_country);
  });

  const selectedIcaos = new Set(selected.map((row) => row.icao_code || row.ident));
  const runwaysByAirport = new Map();
  for (const rwy of rawRunways) {
    if (!selectedIcaos.has(rwy.airport_ident) || rwy.closed === '1') continue;
    const list = runwaysByAirport.get(rwy.airport_ident) ?? [];
    list.push({
      ident: [rwy.le_ident, rwy.he_ident].filter(Boolean).join('/'),
      lengthM: ftToMeters(rwy.length_ft),
      widthM: ftToMeters(rwy.width_ft),
      surface: rwy.surface || null,
    });
    runwaysByAirport.set(rwy.airport_ident, list);
  }

  const airports = selected
    .map((row) => {
      const icao = row.icao_code || row.ident;
      return {
        icao,
        iata: row.iata_code,
        name: row.name,
        city: CITY_OVERRIDES[icao] ?? (row.municipality || row.name),
        country: row.iso_country,
        type: row.type,
        continent: row.continent,
        lat: Math.round(Number(row.latitude_deg) * 10000) / 10000,
        lon: Math.round(Number(row.longitude_deg) * 10000) / 10000,
        elevationM: ftToMeters(row.elevation_ft),
        runways: runwaysByAirport.get(icao) ?? [],
      };
    })
    .sort((a, b) => {
      if (a.country === 'PL' && b.country !== 'PL') return -1;
      if (b.country === 'PL' && a.country !== 'PL') return 1;
      return a.icao.localeCompare(b.icao);
    });

  airports.forEach(validateAirport);
  assertShape(airports.length > 100, 'too few airports selected');
  assertShape(airports.filter((a) => a.country === 'PL').length >= 10, 'too few Polish airports');

  mkdirSync(resolve('data'), { recursive: true });
  const payload = {
    source: 'OurAirports (public domain)',
    sourceUrl: 'https://ourairports.com/data/',
    updatedAt: new Date().toISOString(),
    count: airports.length,
    polishCount: airports.filter((a) => a.country === 'PL').length,
    airports,
  };
  writeFileSync(resolve('data/airports.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(
    `OurAirports snapshot written: ${payload.count} airports (${payload.polishCount} in Poland).`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
