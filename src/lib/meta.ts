/*
 * Per-page document metadata for client navigation: title, description, canonical, hreflang
 * pairs, Open Graph and Twitter text and the web app manifest of the page's language. The static HTML written by the build carries the same
 * values for the first load, so crawlers and link previews never depend on this code.
 */
import { SITE_URL } from './config';
import type { Locale } from './i18n';
import { metaText, type MetaAirport } from './metaText';
import { buildPath, type PageId } from './routes';

interface MetaInput {
  locale: Locale;
  page: PageId;
  icao?: string;
  airport?: MetaAirport;
}

function setTag(selector: string, attribute: string, value: string): void {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
}

export function applyMeta({ locale, page, icao, airport }: MetaInput): void {
  const { title, description } = metaText(locale, page, airport);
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
  setTag(
    'link[rel="manifest"]',
    'href',
    locale === 'en' ? '/manifest-en.webmanifest' : '/manifest.webmanifest',
  );
}
