/*
 * Unit tests of the airport search and of the sorting: accents are folded, exact codes and
 * cities come first, and airports without a value stay last in both directions.
 */
import { describe, expect, it } from 'vitest';
import { fold, searchAirports } from '../src/lib/search';
import { nextSort, readSort, sortAirports } from '../src/lib/sort';
import type { Airport, Metar } from '../src/lib/types';

const airport = (iata: string, icao: string, city: string, cityPl: string | null = null) =>
  ({ iata, icao, city, cityPl, name: `${city} Airport`, namePl: null, country: 'PL' }) as Airport;

const list = [
  airport('KTW', 'EPKT', 'Katowice'),
  airport('KRK', 'EPKK', 'Krakow', 'Kraków'),
  airport('LCJ', 'EPLL', 'Lodz', 'Łódź'),
  airport('GDN', 'EPGD', 'Gdansk', 'Gdańsk'),
];
const codes = (airports: Airport[]) => airports.map((a) => a.iata);

describe('searchAirports', () => {
  it('folds Polish letters both ways', () => {
    expect(fold('Łódź')).toBe('lodz');
    expect(codes(searchAirports(list, 'lodz'))).toEqual(['LCJ']);
    expect(codes(searchAirports(list, 'Łó'))).toEqual(['LCJ']);
    expect(codes(searchAirports(list, 'gdańsk'))).toEqual(['GDN']);
  });

  it('puts an exact code before a match inside a name', () => {
    const mixed = [airport('ABC', 'XXXX', 'Krkville'), ...list];
    expect(codes(searchAirports(mixed, 'krk'))).toEqual(['KRK', 'ABC']);
  });

  it('returns everything for an empty query and nothing for an unknown one', () => {
    expect(searchAirports(list, '  ')).toHaveLength(4);
    expect(searchAirports(list, 'zzz')).toEqual([]);
  });
});

describe('sortAirports', () => {
  const metars = {
    EPKT: { tempC: 5, windKt: 3, flightCategory: 'VFR' },
    EPKK: { tempC: -2, windKt: 12, flightCategory: 'LIFR' },
    EPLL: { tempC: null, windKt: 7, flightCategory: null },
  } as unknown as Record<string, Metar>;

  it('sorts by a value and keeps missing ones last both ways', () => {
    expect(
      codes(sortAirports(list, metars, { sort: 'temp', dir: 'asc' }, 'pl')).slice(0, 2),
    ).toEqual(['KRK', 'KTW']);
    expect(
      codes(sortAirports(list, metars, { sort: 'temp', dir: 'desc' }, 'pl')).slice(0, 2),
    ).toEqual(['KTW', 'KRK']);
    expect(codes(sortAirports(list, metars, { sort: 'category', dir: 'asc' }, 'pl'))[0]).toBe(
      'KRK',
    );
  });

  it('reads and turns the direction in the address', () => {
    expect(readSort(new URLSearchParams('sort=wind&dir=desc'))).toEqual({
      sort: 'wind',
      dir: 'desc',
    });
    expect(readSort(new URLSearchParams('sort=nope')).sort).toBeNull();
    expect(nextSort({ sort: 'wind', dir: 'asc' }, 'wind').dir).toBe('desc');
    expect(nextSort({ sort: 'wind', dir: 'desc' }, 'temp').dir).toBe('asc');
  });
});
