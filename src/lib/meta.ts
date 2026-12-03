/*
 * Per-page document metadata for client navigation: title, description, canonical, hreflang
 * pairs and Open Graph and Twitter text. The static HTML written by the build carries the same
 * values for the first load, so crawlers and link previews never depend on this code.
 */
import { SITE_URL } from './config';
import { t, type Locale, type MessageKey } from './i18n';
import { airportCity, airportName } from './names';
import { buildPath, type PageId } from './routes';

interface MetaInput {
  locale: Locale;
  page: PageId;
  icao?: string;
  airport?: {
    name: string;
    iata: string;
    city: string;
    namePl?: string | null;
    cityPl?: string | null;
  };
}

function setTag(selector: string, attribute: string, value: string): void {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
}

export function applyMeta({ locale, page, icao, airport }: MetaInput): void {
  const key = `meta.${page}` as const;
  const params = airport
    ? {
        name: airportName(airport, locale),
        iata: airport.iata,
        city: airportCity(airport, locale),
      }
    : undefined;
  const title = t(locale, `${key}.title` as MessageKey, params);
  const description = t(locale, `${key}.description` as MessageKey, params);
  const here = `${SITE_URL}${buildPath(locale, page, icao)}`;
  document.title = title;
  document.documentElement.lang = locale;
  setTag('meta[name="description"]', 'content', description);
  setTag('link[rel="canonical"]', 'href', here);
  setTag(
    'link[rel="alternate"][hreflang="pl"]',
    'href',
    `${SITE_URL}${buildPath('pl', page, icao)}`,
  );
  setTag(
    'link[rel="alternate"][hreflang="en"]',
    'href',
    `${SITE_URL}${buildPath('en', page, icao)}`,
  );
  setTag(
    'link[rel="alternate"][hreflang="x-default"]',
    'href',
    `${SITE_URL}${buildPath('pl', page, icao)}`,
  );
  setTag('meta[property="og:title"]', 'content', title);
  setTag('meta[property="og:description"]', 'content', description);
  setTag('meta[property="og:url"]', 'content', here);
  setTag('meta[property="og:locale"]', 'content', locale === 'pl' ? 'pl_PL' : 'en_GB');
  setTag('meta[name="twitter:title"]', 'content', title);
  setTag('meta[name="twitter:description"]', 'content', description);
}
