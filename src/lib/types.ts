/*
 * Shared data types for the Skyboard snapshots and the Worker responses.
 */
export interface Runway {
  ident: string;
  lengthM: number | null;
  widthM: number | null;
  surface: string | null;
}

export interface Airport {
  icao: string;
  iata: string;
  name: string;
  city: string;
  country: string;
  type: string;
  continent?: string;
  lat: number;
  lon: number;
  elevationM: number | null;
  runways: Runway[];
}

export interface Metar {
  icao: string;
  reportTime: string | null;
  obsTime?: number | null;
  tempC: number | null;
  dewpointC: number | null;
  windDir: number | null;
  windKt: number | null;
  visibility: string | number | null;
  qnhHpa: number | null;
  flightCategory: string | null;
  cover: string | null;
  rawOb: string | null;
}

export interface AirportsSnapshot {
  source: string;
  sourceUrl: string;
  updatedAt: string;
  count: number;
  polishCount: number;
  airports: Airport[];
}

export interface WeatherSnapshot {
  source: string;
  sourceUrl: string;
  updatedAt: string;
  count: number;
  metars: Record<string, Metar>;
}

export interface TrendPoint {
  t: number;
  tempC: number | null;
  windKt: number | null;
  qnhHpa: number | null;
}

export interface TrendSnapshot {
  updatedAt: string;
  hours: number;
  series: Record<string, TrendPoint[]>;
}

export interface Summary {
  source: string;
  updatedAt: string;
  airports: number;
  observed: number;
  polishObserved: number;
  categories: Record<'VFR' | 'MVFR' | 'IFR' | 'LIFR', number>;
  warmest: Metar | null;
  coldest: Metar | null;
  windiest: Metar | null;
  restricted: string[];
  featured: Array<{
    icao: string;
    iata: string;
    city: string;
    tempC: number | null;
    windDir: number | null;
    windKt: number | null;
    flightCategory: string | null;
    reportTime: string | null;
  }>;
  polishTempTrend: Array<{ t: number; value: number }>;
  polishWindTrend: Array<{ t: number; value: number }>;
}

export interface BoardFlight {
  number?: string;
  status?: string;
  movement?: {
    airport?: { iata?: string; name?: string };
    scheduledTime?: { local?: string };
    gate?: string;
  };
}

export interface BoardResponse {
  icao: string;
  status: 'ok' | 'not_connected' | 'error';
  departures?: BoardFlight[];
  arrivals?: BoardFlight[];
}

export interface Credit {
  file: string;
  title: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
}

export const CATEGORIES = ['VFR', 'MVFR', 'IFR', 'LIFR'] as const;
export type Category = (typeof CATEGORIES)[number];
