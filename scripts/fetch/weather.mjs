/*
 * Fetches public-domain METAR observations from aviationweather.gov for the airports in
 * data/airports.json and their TAF forecasts. Writes data/weather.json (latest
 * report per airport), data/taf.json (the current TAF per airport), data/trend.json
 * (the last 24 hours of reports for Polish airports) and data/summary.json (the figures shown
 * in the home page hero and the Polish extremes, with the Polish city names from data/names-pl.json when present).
 * Every record is validated; a changed upstream shape fails the job. A 5xx answer or a
 * network error is retried three times with a growing pause before the job gives up.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertShape } from './lib/csv.mjs';
import { validateMetarRecord } from './lib/validate.mjs';

const METAR_URL = 'https://aviationweather.gov/api/data/metar';
const TAF_URL = 'https://aviationweather.gov/api/data/taf';
const USER_AGENT = 'Skyboard/1.0 (+https://github.com/dawidolko/Skyboard-Platform-React)';
const BATCH_SIZE = 40;
const TAF_BATCH = 20;
const REQUEST_GAP_MS = 1200;
const FEATURED = ['EPWA', 'EPKK', 'EPGD', 'EPKT', 'EPWR', 'EPPO'];

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function withRetry(task) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      const transient = !/ 4\d\d$/.test(error.message);
      if (!transient || attempt === 3) throw error;
      console.log(`${error.message}, attempt ${attempt} of 3`);
      await sleep(5000 * attempt);
    }
  }
}

async function fetchRecordsOnce(ids, hours) {
  const query = `ids=${encodeURIComponent(ids.join(','))}&format=json${hours ? `&hours=${hours}` : ''}`;
  const response = await fetch(`${METAR_URL}?${query}`, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 204) return [];
  if (!response.ok) {
    throw new Error(`aviationweather.gov ${response.status}`);
  }
  const data = await response.json();
  assertShape(Array.isArray(data), 'METAR response must be an array');
  data.forEach(validateMetarRecord);
  return data;
}

const fetchRecords = (ids, hours) => withRetry(() => fetchRecordsOnce(ids, hours));

async function fetchTafs(ids) {
  const response = await fetch(`${TAF_URL}?ids=${encodeURIComponent(ids.join(','))}&format=json`, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 204) return {};
  if (!response.ok) throw new Error(`aviationweather.gov TAF ${response.status}`);
  const data = await response.json();
  assertShape(Array.isArray(data), 'TAF response must be an array');
  const tafs = {};
  for (const item of data) {
    assertShape(typeof item.icaoId === 'string', 'TAF record without icaoId');
    assertShape(typeof item.rawTAF === 'string', `TAF record without text for ${item.icaoId}`);
    if (tafs[item.icaoId]) continue;
    tafs[item.icaoId] = {
      issueTime: typeof item.issueTime === 'string' ? item.issueTime : null,
      validFrom: typeof item.validTimeFrom === 'number' ? item.validTimeFrom : null,
      validTo: typeof item.validTimeTo === 'number' ? item.validTimeTo : null,
      raw: item.rawTAF.slice(0, 1200),
    };
  }
  return tafs;
}

function toMetar(item) {
  return {
    icao: item.icaoId,
    reportTime: item.reportTime ?? null,
    obsTime: typeof item.obsTime === 'number' ? item.obsTime : null,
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

function hourlyMean(trend, key) {
  const buckets = new Map();
  for (const points of Object.values(trend)) {
    for (const point of points) {
      if (typeof point[key] !== 'number') continue;
      const bucket = Math.floor(point.t / 3600) * 3600;
      const list = buckets.get(bucket) ?? [];
      list.push(point[key]);
      buckets.set(bucket, list);
    }
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([t, values]) => ({
      t,
      value: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10,
    }));
}

function pick(list, better) {
  return list.reduce((best, item) => (best === null || better(item, best) ? item : best), null);
}

async function main() {
  const airportsPath = resolve('data/airports.json');
  if (!existsSync(airportsPath)) {
    throw new Error('data/airports.json is missing. Run npm run fetch:airports first.');
  }
  const { airports } = JSON.parse(readFileSync(airportsPath, 'utf8'));
  const namesPath = resolve('data/names-pl.json');
  const namesPl = existsSync(namesPath) ? JSON.parse(readFileSync(namesPath, 'utf8')).airports : {};
  const icaos = airports.map((airport) => airport.icao);
  const polishIcaos = airports.filter((a) => a.country === 'PL').map((a) => a.icao);

  const byIcao = {};
  for (let i = 0; i < icaos.length; i += BATCH_SIZE) {
    const records = await fetchRecords(icaos.slice(i, i + BATCH_SIZE));
    for (const item of records) byIcao[item.icaoId] = toMetar(item);
    await sleep(REQUEST_GAP_MS);
  }
  assertShape(Object.keys(byIcao).length > 50, 'too few METAR observations returned');

  const history = await fetchRecords(polishIcaos, 24);
  const trend = {};
  for (const item of history) {
    if (typeof item.obsTime !== 'number') continue;
    const list = trend[item.icaoId] ?? [];
    list.push({
      t: item.obsTime,
      tempC: typeof item.temp === 'number' ? item.temp : null,
      windKt: typeof item.wspd === 'number' ? item.wspd : null,
      qnhHpa: typeof item.altim === 'number' ? Math.round(item.altim) : null,
    });
    trend[item.icaoId] = list;
  }
  for (const list of Object.values(trend)) list.sort((a, b) => a.t - b.t);

  await sleep(REQUEST_GAP_MS);
  const tafs = {};
  for (let i = 0; i < icaos.length; i += TAF_BATCH) {
    const ids = icaos.slice(i, i + TAF_BATCH);
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        Object.assign(tafs, await fetchTafs(ids));
        break;
      } catch (error) {
        console.log(`${error.message}, attempt ${attempt} of 3`);
        await sleep(3000 * attempt);
      }
    }
    await sleep(REQUEST_GAP_MS);
  }
  assertShape(Object.keys(tafs).length > 20, 'too few TAF forecasts returned');

  const updatedAt = new Date().toISOString();
  writeFileSync(
    resolve('data/taf.json'),
    `${JSON.stringify(
      {
        source: 'aviationweather.gov Data API (public domain)',
        sourceUrl: 'https://aviationweather.gov/data/api/',
        updatedAt,
        count: Object.keys(tafs).length,
        tafs,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );
  writeFileSync(
    resolve('data/weather.json'),
    `${JSON.stringify(
      {
        source: 'aviationweather.gov Data API (public domain)',
        sourceUrl: 'https://aviationweather.gov/data/api/',
        updatedAt,
        count: Object.keys(byIcao).length,
        metars: byIcao,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );
  writeFileSync(
    resolve('data/trend.json'),
    `${JSON.stringify(
      {
        source: 'aviationweather.gov Data API (public domain)',
        updatedAt,
        hours: 24,
        series: trend,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );

  const all = Object.values(byIcao);
  const polish = all.filter((m) => polishIcaos.includes(m.icao));
  const categories = { VFR: 0, MVFR: 0, IFR: 0, LIFR: 0 };
  for (const m of all) {
    if (m.flightCategory && m.flightCategory in categories) categories[m.flightCategory] += 1;
  }
  const withTemp = polish.filter((m) => m.tempC !== null);
  const withWind = polish.filter((m) => m.windKt !== null);
  const place = (m) => {
    if (!m) return null;
    const city = airports.find((a) => a.icao === m.icao)?.city ?? null;
    return { ...m, city, cityPl: namesPl[m.icao]?.city ?? city };
  };
  const summary = {
    source: 'aviationweather.gov Data API and OurAirports',
    updatedAt,
    airports: airports.length,
    observed: all.length,
    polishObserved: polish.length,
    categories,
    warmest: place(pick(withTemp, (a, b) => a.tempC > b.tempC)),
    coldest: place(pick(withTemp, (a, b) => a.tempC < b.tempC)),
    windiest: place(pick(withWind, (a, b) => a.windKt > b.windKt)),
    restricted: all
      .filter((m) => m.flightCategory === 'IFR' || m.flightCategory === 'LIFR')
      .map((m) => m.icao),
    featured: FEATURED.filter((icao) => byIcao[icao]).map((icao) => {
      const airport = airports.find((a) => a.icao === icao);
      const m = byIcao[icao];
      return {
        icao,
        iata: airport.iata,
        city: airport.city,
        cityPl: namesPl[icao]?.city ?? airport.city,
        tempC: m.tempC,
        windDir: m.windDir,
        windKt: m.windKt,
        flightCategory: m.flightCategory,
        reportTime: m.reportTime,
      };
    }),
    polishTempTrend: hourlyMean(trend, 'tempC'),
    polishWindTrend: hourlyMean(trend, 'windKt'),
  };
  writeFileSync(resolve('data/summary.json'), `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
  console.log(
    `METAR snapshot: ${all.length} airports, ${Object.keys(trend).length} Polish trend series.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
