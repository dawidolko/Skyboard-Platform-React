/*
 * Polish forms of the data shown in the interface: airport and city names from the Wikidata
 * snapshot (data/names-pl.json, CC0), airport types and runway surfaces from a fixed
 * dictionary, and the source names with their licence in the visitor's language. English
 * pages get the original OurAirports text.
 */
import type { Airport } from './types';
import type { Locale } from './i18n';

const TYPES: Record<string, Record<Locale, string>> = {
  large_airport: { pl: 'duży port lotniczy', en: 'large airport' },
  medium_airport: { pl: 'średni port lotniczy', en: 'medium airport' },
  small_airport: { pl: 'małe lotnisko', en: 'small airport' },
  heliport: { pl: 'lądowisko dla śmigłowców', en: 'heliport' },
  seaplane_base: { pl: 'baza wodnosamolotów', en: 'seaplane base' },
  closed: { pl: 'zamknięte', en: 'closed' },
};

const SURFACES: Array<{ match: RegExp; label: Record<Locale, string> }> = [
  {
    match: /^(asp|asph|asphalt)[^a-z]*(conc|con)/i,
    label: { pl: 'asfalt i beton', en: 'asphalt and concrete' },
  },
  {
    match: /^(conc|con)[^a-z]*(asp|asph)/i,
    label: { pl: 'beton i asfalt', en: 'concrete and asphalt' },
  },
  { match: /^asphalt concrete/i, label: { pl: 'beton asfaltowy', en: 'asphalt concrete' } },
  { match: /^(asp|asph|asphalt)/i, label: { pl: 'asfalt', en: 'asphalt' } },
  { match: /^(con|conc|concrete|pem)/i, label: { pl: 'beton', en: 'concrete' } },
  { match: /^(grs|grass|gre)/i, label: { pl: 'trawa', en: 'grass' } },
  { match: /^water/i, label: { pl: 'woda', en: 'water' } },
  { match: /^unk/i, label: { pl: 'nieznana', en: 'unknown' } },
];

export function airportName(airport: Pick<Airport, 'name' | 'namePl'>, locale: Locale): string {
  return locale === 'pl' && airport.namePl ? airport.namePl : airport.name;
}

export function airportCity(airport: Pick<Airport, 'city' | 'cityPl'>, locale: Locale): string {
  return locale === 'pl' && airport.cityPl ? airport.cityPl : airport.city;
}

export function airportType(type: string, locale: Locale): string {
  return TYPES[type]?.[locale] ?? type.replaceAll('_', ' ');
}

export function runwaySurface(code: string | null, locale: Locale): string {
  if (!code) return '—';
  const found = SURFACES.find((entry) => entry.match.test(code.trim()));
  return found ? found.label[locale] : code;
}

export function sourceName(source: string, locale: Locale): string {
  if (locale === 'en') return source;
  return source.replace('(public domain)', '(domena publiczna)').replace(' and ', ' i ');
}

export function placeLabel(
  place: { icao: string; city?: string | null; cityPl?: string | null } | null,
  locale: Locale,
): string {
  if (!place) return '—';
  const city = locale === 'pl' ? (place.cityPl ?? place.city) : place.city;
  return city ? `${city} (${place.icao})` : place.icao;
}
