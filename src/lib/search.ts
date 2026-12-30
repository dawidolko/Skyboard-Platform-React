/*
 * Airport search shared by the hero, the header dialog and the list: folds Polish and other
 * accents so "Krakow" finds Kraków, and ranks an exact code first, then a code or city that
 * starts with the words, then a match anywhere in the names.
 */
import type { Airport } from './types';

type Searchable = Pick<Airport, 'iata' | 'icao' | 'city' | 'name' | 'cityPl' | 'namePl'>;

export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/ø/g, 'o')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function matchRank(airport: Searchable, needle: string): number {
  const codes = [airport.iata, airport.icao].map((code) => fold(code ?? ''));
  const cities = [airport.city, airport.cityPl].map((city) => fold(city ?? ''));
  const names = [airport.name, airport.namePl].map((name) => fold(name ?? ''));
  if (codes.includes(needle)) return 0;
  if (cities.includes(needle)) return 1;
  if (cities.some((city) => city.startsWith(needle))) return 2;
  if (codes.some((code) => code.startsWith(needle))) return 3;
  if ([...cities, ...names, ...codes].some((text) => text.includes(needle))) return 4;
  return -1;
}

export function searchAirports<T extends Searchable>(airports: T[], query: string): T[] {
  const needle = fold(query);
  if (!needle) return airports;
  return airports
    .map((airport) => ({ airport, rank: matchRank(airport, needle) }))
    .filter((entry) => entry.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.airport);
}
