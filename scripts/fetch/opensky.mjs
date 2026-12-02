/*
 * Fetches the aircraft over Poland from the OpenSky Network REST API with anonymous access
 * (no account, no key; non-commercial use under the OpenSky terms) and writes
 * data/aircraft.json: one state vector per aircraft with callsign, country of registration
 * (with its ISO code, so the page can name it in Polish), position, altitude, speed and
 * heading. One request per run, inside the anonymous daily credit limit. The job keeps the previous file when OpenSky cannot be reached or limits it.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertShape } from './lib/csv.mjs';

const URL_STATES = 'https://opensky-network.org/api/states/all';
const BOX = { lamin: 49.0, lomin: 14.1, lamax: 54.9, lomax: 24.2 };
const USER_AGENT = 'Skyboard/1.0 (+https://github.com/dawidolko/Skyboard-Platform-React)';
const OUT = resolve('data/aircraft.json');

const ALIASES = {
  'Republic of Korea': 'KR',
  "Democratic People's Republic of Korea": 'KP',
  'Kingdom of the Netherlands': 'NL',
  'Czech Republic': 'CZ',
  'Russian Federation': 'RU',
  'Republic of Moldova': 'MD',
  'United States': 'US',
  'Viet Nam': 'VN',
  'Iran, Islamic Republic of': 'IR',
  'Syrian Arab Republic': 'SY',
  Turkey: 'TR',
  'Republic of North Macedonia': 'MK',
};

const COUNTRY_CODES = (() => {
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  const map = new Map(Object.entries(ALIASES));
  for (let a = 65; a <= 90; a += 1) {
    for (let b = 65; b <= 90; b += 1) {
      const code = String.fromCharCode(a, b);
      const name = names.of(code);
      if (name && name !== code && !map.has(name)) map.set(name, code);
    }
  }
  return map;
})();

const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);

function toAircraft(row) {
  assertShape(Array.isArray(row) && row.length >= 11, 'OpenSky state vector has a changed shape');
  const callsign = typeof row[1] === 'string' ? row[1].trim().slice(0, 8) : '';
  return {
    icao24: String(row[0]).slice(0, 6),
    callsign: callsign || null,
    country: typeof row[2] === 'string' ? row[2].slice(0, 60) : null,
    countryCode: typeof row[2] === 'string' ? (COUNTRY_CODES.get(row[2]) ?? null) : null,
    lon: num(row[5]),
    lat: num(row[6]),
    altM: num(row[7]) ?? num(row[13]),
    onGround: row[8] === true,
    speedMs: num(row[9]),
    heading: num(row[10]),
  };
}

async function main() {
  const query = new URLSearchParams(Object.entries(BOX).map(([k, v]) => [k, String(v)]));
  const response = await fetch(`${URL_STATES}?${query}`, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error(`OpenSky ${response.status}`);
  const body = await response.json();
  assertShape(typeof body.time === 'number', 'OpenSky response without time');
  const states = Array.isArray(body.states) ? body.states : [];
  const aircraft = states
    .map(toAircraft)
    .filter((a) => a.lat !== null && a.lon !== null)
    .sort((a, b) => (b.altM ?? 0) - (a.altM ?? 0))
    .slice(0, 400);
  writeFileSync(
    OUT,
    `${JSON.stringify(
      {
        source: 'OpenSky Network (anonymous access, non-commercial use)',
        sourceUrl: 'https://opensky-network.org/',
        updatedAt: new Date(body.time * 1000).toISOString(),
        box: BOX,
        count: aircraft.length,
        aircraft,
      },
      null,
      2,
    )}\n`,
  );
  console.log(
    `aircraft: ${aircraft.length} over Poland at ${new Date(body.time * 1000).toISOString()}`,
  );
}

main().catch((error) => {
  if (existsSync(OUT)) {
    console.log(`aircraft: kept the previous file (${error.message})`);
    return;
  }
  console.error(error);
  process.exitCode = 1;
});
