/*
 * Sorting of airport lists by code, city, country or a value of the latest METAR. Airports
 * without a value stay at the end in both directions, and the state lives in the URL as
 * ?sort= and ?dir=.
 */
import { countryName } from './format';
import type { Locale } from './i18n';
import { airportCity } from './names';
import type { Airport, Metar } from './types';

export const SORT_KEYS = ['airport', 'city', 'country', 'temp', 'wind', 'qnh', 'category'] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = 'asc' | 'desc';

export interface SortState {
  sort: SortKey | null;
  dir: SortDir;
}

const CATEGORY_ORDER: Record<string, number> = { LIFR: 0, IFR: 1, MVFR: 2, VFR: 3 };

export function readSort(params: URLSearchParams): SortState {
  const sort = params.get('sort') as SortKey | null;
  return {
    sort: sort && SORT_KEYS.includes(sort) ? sort : null,
    dir: params.get('dir') === 'desc' ? 'desc' : 'asc',
  };
}

export function nextSort(state: SortState, key: SortKey): Record<string, string | null> {
  const dir = state.sort === key && state.dir === 'asc' ? 'desc' : 'asc';
  return { sort: key, dir, page: null };
}

export function sortAirports(
  airports: Airport[],
  metars: Record<string, Metar>,
  { sort, dir }: SortState,
  locale: Locale,
): Airport[] {
  if (!sort) return airports;
  const value = (airport: Airport): number | string | null => {
    const metar = metars[airport.icao];
    switch (sort) {
      case 'temp':
        return metar?.tempC ?? null;
      case 'wind':
        return metar?.windKt ?? null;
      case 'qnh':
        return metar?.qnhHpa ?? null;
      case 'category':
        return CATEGORY_ORDER[metar?.flightCategory ?? ''] ?? null;
      case 'city':
        return airportCity(airport, locale);
      case 'country':
        return countryName(airport.country, locale);
      default:
        return airport.iata;
    }
  };
  const factor = dir === 'asc' ? 1 : -1;
  return airports
    .map((airport) => ({ airport, key: value(airport) }))
    .sort((a, b) => {
      if (a.key === null || b.key === null) return Number(a.key === null) - Number(b.key === null);
      if (typeof a.key === 'number' && typeof b.key === 'number') return (a.key - b.key) * factor;
      return String(a.key).localeCompare(String(b.key), locale) * factor;
    })
    .map((entry) => entry.airport);
}
