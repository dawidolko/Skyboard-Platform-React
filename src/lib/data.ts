/*
 * Snapshot loading for Skyboard: the small summary is bundled; the airport, weather, TAF,
 * trend and OpenSky aircraft snapshots and the map outline load on demand through TanStack
 * Query, and the airports come with their Polish names from the Wikidata snapshot. Also
 * freshness checks and the geographic helpers used by the lists and the map.
 */
import { useQuery } from '@tanstack/react-query';
import summaryJson from '../../data/summary.json';
import { REFRESH_HOURS, STALE_FACTOR } from './config';
import type {
  AircraftSnapshot,
  AirportsSnapshot,
  Airport,
  Metar,
  NamesSnapshot,
  Summary,
  TafSnapshot,
  TrendSnapshot,
  WeatherSnapshot,
} from './types';

export const SUMMARY = summaryJson as unknown as Summary;

export interface Outline {
  width: number;
  height: number;
  bounds: { lonMin: number; lonMax: number; latMin: number; latMax: number };
  countries: Array<{ iso: string; name: string; d: string }>;
}

export function useAirports() {
  return useQuery({
    queryKey: ['airports'],
    staleTime: Infinity,
    queryFn: async () => {
      const [airports, names] = await Promise.all([
        import('../../data/airports.json'),
        import('../../data/names-pl.json'),
      ]);
      const snapshot = airports.default as unknown as AirportsSnapshot;
      const polish = (names.default as unknown as NamesSnapshot).airports;
      return {
        ...snapshot,
        airports: snapshot.airports.map((airport) => ({
          ...airport,
          namePl: polish[airport.icao]?.name ?? null,
          cityPl: polish[airport.icao]?.city ?? null,
        })),
      };
    },
  });
}

export function useWeather() {
  return useQuery({
    queryKey: ['weather'],
    staleTime: Infinity,
    queryFn: async () =>
      (await import('../../data/weather.json')).default as unknown as WeatherSnapshot,
  });
}

export function useTaf() {
  return useQuery({
    queryKey: ['taf'],
    staleTime: Infinity,
    queryFn: async () => (await import('../../data/taf.json')).default as unknown as TafSnapshot,
  });
}

export function useAircraft() {
  return useQuery({
    queryKey: ['aircraft'],
    staleTime: Infinity,
    queryFn: async () =>
      (await import('../../data/aircraft.json')).default as unknown as AircraftSnapshot,
  });
}

export function useTrend() {
  return useQuery({
    queryKey: ['trend'],
    staleTime: Infinity,
    queryFn: async () =>
      (await import('../../data/trend.json')).default as unknown as TrendSnapshot,
  });
}

export function useOutline(enabled = true) {
  return useQuery({
    queryKey: ['outline'],
    staleTime: Infinity,
    enabled,
    queryFn: async () => {
      const response = await fetch('/geo/europe.json');
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as Outline;
    },
  });
}

export function isStale(updatedAt: string, now = Date.now()): boolean {
  const age = now - Date.parse(updatedAt);
  return Number.isFinite(age) && age > REFRESH_HOURS * STALE_FACTOR * 3_600_000;
}

export function formatStamp(iso: string, locale: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date);
}

export function distanceKm(a: Pick<Airport, 'lat' | 'lon'>, b: Pick<Airport, 'lat' | 'lon'>) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function categoryOf(metar: Metar | undefined): string | null {
  return metar?.flightCategory ?? null;
}

export function project(
  outline: Pick<Outline, 'width' | 'height' | 'bounds'>,
  lat: number,
  lon: number,
): { x: number; y: number } | null {
  const { lonMin, lonMax, latMin, latMax } = outline.bounds;
  if (lon < lonMin || lon > lonMax || lat < latMin || lat > latMax) return null;
  const merc = (value: number) => Math.log(Math.tan(Math.PI / 4 + (value * Math.PI) / 360));
  const spanY = merc(latMax) - merc(latMin);
  return {
    x: ((lon - lonMin) / (lonMax - lonMin)) * outline.width,
    y: ((merc(latMax) - merc(lat)) / spanY) * outline.height,
  };
}
