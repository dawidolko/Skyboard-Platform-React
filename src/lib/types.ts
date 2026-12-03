/*
 * Shared data types for the Skyboard snapshots.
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
  namePl?: string | null;
  cityPl?: string | null;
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

export interface NamesSnapshot {
  source: string;
  sourceUrl: string;
  licence: string;
  updatedAt: string;
  count: number;
  airports: Record<string, { name: string | null; city: string | null }>;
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

export type SummaryPlace = Metar & { city?: string | null; cityPl?: string | null };

export interface Summary {
  source: string;
  updatedAt: string;
  airports: number;
  observed: number;
  polishObserved: number;
  categories: Record<'VFR' | 'MVFR' | 'IFR' | 'LIFR', number>;
  warmest: SummaryPlace | null;
  coldest: SummaryPlace | null;
  windiest: SummaryPlace | null;
  restricted: string[];
  featured: Array<{
    icao: string;
    iata: string;
    city: string;
    cityPl?: string;
    tempC: number | null;
    windDir: number | null;
    windKt: number | null;
    flightCategory: string | null;
    reportTime: string | null;
  }>;
  polishTempTrend: Array<{ t: number; value: number }>;
  polishWindTrend: Array<{ t: number; value: number }>;
}

export interface Taf {
  issueTime: string | null;
  validFrom: number | null;
  validTo: number | null;
  raw: string;
}

export interface TafSnapshot {
  source: string;
  sourceUrl: string;
  updatedAt: string;
  count: number;
  tafs: Record<string, Taf>;
}

export interface Aircraft {
  icao24: string;
  callsign: string | null;
  country: string | null;
  countryCode: string | null;
  lon: number;
  lat: number;
  altM: number | null;
  onGround: boolean;
  speedMs: number | null;
  heading: number | null;
}

export interface AircraftSnapshot {
  source: string;
  sourceUrl: string;
  updatedAt: string;
  count: number;
  aircraft: Aircraft[];
}

export interface Credit {
  file: string;
  title: string;
  titlePl: string;
  author: string;
  source: string;
  license: string;
  licensePl?: string;
  licenseUrl: string;
}

export const CATEGORIES = ['VFR', 'MVFR', 'IFR', 'LIFR'] as const;
export type Category = (typeof CATEGORIES)[number];
