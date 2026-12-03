/*
 * Fetches the Polish names of the airports in data/airports.json and of the cities they serve
 * from Wikidata (CC0), matched by ICAO code (property P239), and writes data/names-pl.json.
 * Queries go in batches of 100 codes, one at a time with a pause between them, and the job
 * keeps the previous file when Wikidata cannot be reached. For a Polish airport the city is
 * replaced only when it is the English name of the same place (Warsaw becomes Warszawa), and a
 * Polish municipality keeps its own name without the note in brackets (Szczecin(Glewice)).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertShape } from './lib/csv.mjs';

const ENDPOINT = 'https://query.wikidata.org/sparql';
const USER_AGENT = 'Skyboard/1.0 (+https://github.com/dawidolko/Skyboard-Platform-React)';
const OUT = resolve('data/names-pl.json');
const BATCH = 100;

function sleep(ms) {
  return new Promise((done) => setTimeout(done, ms));
}

function upperFirst(text) {
  return text ? text.charAt(0).toLocaleUpperCase('pl') + text.slice(1) : text;
}

function query(codes) {
  const values = codes.map((code) => `"${code}"`).join(' ');
  return `SELECT ?icao ?label ?cityPl ?cityEn WHERE {
  VALUES ?icao { ${values} }
  ?item wdt:P239 ?icao .
  OPTIONAL { ?item rdfs:label ?label FILTER(LANG(?label) = "pl") }
  OPTIONAL {
    ?item wdt:P931 ?city .
    ?city rdfs:label ?cityPl FILTER(LANG(?cityPl) = "pl")
    OPTIONAL { ?city rdfs:label ?cityEn FILTER(LANG(?cityEn) = "en") }
  }
}`;
}

async function run(codes) {
  const url = `${ENDPOINT}?query=${encodeURIComponent(query(codes))}`;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/sparql-results+json' },
      signal: AbortSignal.timeout(60_000),
    });
    if (response.ok) return (await response.json()).results.bindings;
    if (response.status !== 429 && response.status < 500) {
      throw new Error(`Wikidata ${response.status}`);
    }
    const wait = Number(response.headers.get('retry-after')) || 10 * attempt;
    console.log(`Wikidata ${response.status}, waiting ${wait} s`);
    await sleep(wait * 1000);
  }
  throw new Error('Wikidata did not answer after four attempts');
}

async function main() {
  const snapshot = JSON.parse(readFileSync(resolve('data/airports.json'), 'utf8'));
  const airports = new Map(snapshot.airports.map((airport) => [airport.icao, airport]));
  const codes = [...airports.keys()];
  const names = {};
  for (let start = 0; start < codes.length; start += BATCH) {
    const rows = await run(codes.slice(start, start + BATCH));
    for (const row of rows) {
      const icao = row.icao.value;
      const entry = (names[icao] ??= { name: null, city: null, cityScore: -1 });
      if (row.label && !entry.name) entry.name = upperFirst(row.label.value);
      if (row.cityPl) {
        const municipality = airports.get(icao)?.city ?? '';
        const english = row.cityEn?.value ?? '';
        const score =
          english && municipality && english.toLowerCase() === municipality.toLowerCase()
            ? 2
            : row.cityPl.value.toLowerCase() === municipality.toLowerCase()
              ? 1
              : 0;
        const polish = airports.get(icao)?.country === 'PL';
        if (score > entry.cityScore && (score > 0 || !polish)) {
          entry.city = row.cityPl.value;
          entry.cityScore = score;
        }
      }
    }
    await sleep(1500);
  }
  for (const [icao, airport] of airports) {
    const entry = names[icao];
    if (airport.country === 'PL' && entry && !entry.city && airport.city) {
      entry.city = airport.city.replace(/\s*\(.*\)\s*$/, '');
    }
  }
  const clean = Object.fromEntries(
    Object.entries(names)
      .filter(([, entry]) => entry.name || entry.city)
      .map(([icao, entry]) => [icao, { name: entry.name, city: entry.city }])
      .sort(([a], [b]) => a.localeCompare(b)),
  );
  assertShape(Object.keys(clean).length > codes.length / 2, 'Wikidata returned too few names');
  writeFileSync(
    OUT,
    `${JSON.stringify(
      {
        source: 'Wikidata',
        sourceUrl: 'https://www.wikidata.org/',
        licence: 'CC0 1.0',
        updatedAt: new Date().toISOString(),
        count: Object.keys(clean).length,
        airports: clean,
      },
      null,
      2,
    )}\n`,
  );
  console.log(
    `names-pl: ${Object.keys(clean).length} of ${codes.length} airports have Polish names`,
  );
}

main().catch((error) => {
  if (existsSync(OUT)) {
    console.log(`names-pl: kept the previous file (${error.message})`);
    return;
  }
  console.error(error);
  process.exitCode = 1;
});
