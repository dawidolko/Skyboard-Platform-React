/*
 * The title and description of every page, shared by the client (lib/meta.ts) and the build
 * (scripts/postbuild.mjs through the prerender bundle), so both always agree. Airport pages
 * hold several wordings and fit() takes the first whose length suits search results: a title
 * of 50 to 60 characters and a description of 140 to 160.
 */
import { t, type Locale, type MessageKey } from './i18n';
import { airportCity, airportName } from './names';
import type { PageId } from './routes';

export interface MetaAirport {
  name: string;
  iata: string;
  city: string;
  namePl?: string | null;
  cityPl?: string | null;
}

const AIRPORT_TITLES = 10;
const AIRPORT_DESCRIPTIONS = 7;

export function fit(candidates: string[], min: number, max: number): string {
  const inRange = candidates.find((text) => text.length >= min && text.length <= max);
  if (inRange) return inRange;
  return candidates.find((text) => text.length <= max) ?? candidates[candidates.length - 1] ?? '';
}

function variants(locale: Locale, prefix: string, count: number, params: Record<string, string>) {
  return Array.from({ length: count }, (_, index) =>
    t(locale, `${prefix}${index + 1}` as MessageKey, params),
  );
}

export function metaText(
  locale: Locale,
  page: PageId,
  airport?: MetaAirport,
): { title: string; description: string } {
  if (page === 'airport' && airport) {
    const params = {
      name: airportName(airport, locale),
      iata: airport.iata,
      city: airportCity(airport, locale),
    };
    return {
      title: fit(variants(locale, 'meta.airport.title', AIRPORT_TITLES, params), 50, 60),
      description: fit(
        variants(locale, 'meta.airport.description', AIRPORT_DESCRIPTIONS, params),
        140,
        160,
      ),
    };
  }
  return {
    title: t(locale, `meta.${page}.title` as MessageKey),
    description: t(locale, `meta.${page}.description` as MessageKey),
  };
}
