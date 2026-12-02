/*
 * Small schema validators for the upstream records the data jobs accept. A record that does not
 * match makes the job fail instead of publishing a snapshot with a changed or broken shape.
 */
import { assertShape } from './csv.mjs';

const isNumberOrNull = (value) =>
  value === null || (typeof value === 'number' && Number.isFinite(value));
const isStringOrNull = (value) => value === null || typeof value === 'string';

export function validateAirport(airport) {
  assertShape(/^[A-Z]{4}$/.test(airport.icao), `bad ICAO code ${airport.icao}`);
  assertShape(/^[A-Z]{3}$/.test(airport.iata), `bad IATA code for ${airport.icao}`);
  assertShape(/^[A-Z]{2}$/.test(airport.country), `bad country for ${airport.icao}`);
  assertShape(
    Number.isFinite(airport.lat) && Math.abs(airport.lat) <= 90,
    `bad latitude for ${airport.icao}`,
  );
  assertShape(
    Number.isFinite(airport.lon) && Math.abs(airport.lon) <= 180,
    `bad longitude for ${airport.icao}`,
  );
  assertShape(isNumberOrNull(airport.elevationM), `bad elevation for ${airport.icao}`);
  assertShape(Array.isArray(airport.runways), `bad runways for ${airport.icao}`);
}

export function validateMetarRecord(item) {
  assertShape(typeof item.icaoId === 'string', 'METAR record without icaoId');
  assertShape(
    item.wdir === undefined ||
      item.wdir === null ||
      typeof item.wdir === 'number' ||
      item.wdir === 'VRB',
    `METAR field wdir has an unexpected value for ${item.icaoId}`,
  );
  for (const key of ['temp', 'dewp', 'wspd', 'altim']) {
    assertShape(
      item[key] === undefined || item[key] === null || typeof item[key] === 'number',
      `METAR field ${key} has an unexpected type for ${item.icaoId}`,
    );
  }
  assertShape(
    item.fltCat === undefined || item.fltCat === null || typeof item.fltCat === 'string',
    `METAR fltCat has an unexpected type for ${item.icaoId}`,
  );
  assertShape(
    item.reportTime === undefined || isStringOrNull(item.reportTime),
    `METAR reportTime has an unexpected type for ${item.icaoId}`,
  );
}
