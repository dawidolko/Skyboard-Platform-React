/*
 * Fetches public-domain METAR aviation weather observations from aviationweather.gov
 * for the airports in data/airports.json and writes data/weather.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertShape } from './lib/csv.mjs';

const METAR_URL = 'https://aviationweather.gov/api/data/metar';
const USER_AGENT = 'Skyboard/0.2 (+https://skyboard.dawidolko.pl)';
const BATCH_SIZE = 40;

async function fetchBatch(ids) {
  const url = `${METAR_URL}?ids=${encodeURIComponent(ids.join(','))}&format=json`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  });
  if (response.status === 204) return [];
  if (!response.ok) {
    throw new Error(`aviationweather.gov ${response.status} for batch`);
  }
  const data = await response.json();
  assertShape(Array.isArray(data), 'METAR response must be an array');
  return data;
}

async function main() {
  const airportsPath = resolve('data/airports.json');
  if (!existsSync(airportsPath)) {
    throw new Error('data/airports.json is missing. Run npm run fetch:airports first.');
  }
  const { airports } = JSON.parse(readFileSync(airportsPath, 'utf8'));
  const icaos = airports.map((airport) => airport.icao);

  const byIcao = {};
  for (let i = 0; i < icaos.length; i += BATCH_SIZE) {
    const batch = icaos.slice(i, i + BATCH_SIZE);
    const records = await fetchBatch(batch);
    for (const item of records) {
      if (!item || typeof item.icaoId !== 'string') continue;
      byIcao[item.icaoId] = {
        icao: item.icaoId,
        reportTime: item.reportTime ?? null,
        tempC: typeof item.temp === 'number' ? item.temp : null,
        dewpointC: typeof item.dewp === 'number' ? item.dewp : null,
        windDir: typeof item.wdir === 'number' ? item.wdir : null,
        windKt: typeof item.wspd === 'number' ? item.wspd : null,
        visibility: item.visib ?? null,
        qnhHpa: typeof item.altim === 'number' ? Math.round(item.altim) : null,
        flightCategory: typeof item.fltCat === 'string' ? item.fltCat : null,
        cover: typeof item.cover === 'string' ? item.cover : null,
        rawOb: typeof item.rawOb === 'string' ? item.rawOb : null,
      };
    }
  }

  const payload = {
    source: 'aviationweather.gov Data API (public domain)',
    sourceUrl: 'https://aviationweather.gov/data/api/',
    updatedAt: new Date().toISOString(),
    count: Object.keys(byIcao).length,
    metars: byIcao,
  };
  writeFileSync(resolve('data/weather.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`METAR weather snapshot written for ${payload.count} airports.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
