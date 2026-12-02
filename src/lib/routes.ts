/*
 * Route logic for Skyboard: one English slug set for both languages (Polish at /, English at
 * /en/), path building and parsing, and the redirect table from old Polish slugs. The table
 * itself lives in routes.json so the build script reads the same data.
 */
import table from './routes.json';
import type { Locale } from './i18n';

export type PageId =
  | 'home'
  | 'board'
  | 'airports'
  | 'airport'
  | 'weather'
  | 'map'
  | 'sources'
  | 'support'
  | 'accessibility';

export interface ParsedPath {
  locale: Locale;
  page: PageId;
  icao?: string;
}

export const PAGE_SLUGS = table.slugs as Record<Exclude<PageId, 'airport'>, string>;

export const NAV_PAGES: PageId[] = ['board', 'airports', 'weather', 'map'];
export const FOOTER_PAGES: PageId[] = ['sources', 'support', 'accessibility'];
export const REDIRECTS = table.redirects as Record<string, string>;

export function buildPath(locale: Locale, page: PageId, icao?: string): string {
  const prefix = locale === 'en' ? '/en' : '';
  if (page === 'airport') return `${prefix}/airports/${(icao ?? '').toLowerCase()}/`;
  const slug = PAGE_SLUGS[page];
  return slug ? `${prefix}/${slug}/` : `${prefix}/`;
}

export function parsePath(pathname: string): ParsedPath | null {
  const clean = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const english = clean === '/en/' || clean.startsWith('/en/');
  const locale: Locale = english ? 'en' : 'pl';
  const rest = (english ? clean.slice(3) : clean).replace(/^\/+|\/+$/g, '');
  if (rest === '') return { locale, page: 'home' };
  const parts = rest.split('/');
  if (parts[0] === 'airports' && parts.length === 2 && /^[a-z]{4}$/.test(parts[1])) {
    return { locale, page: 'airport', icao: parts[1].toUpperCase() };
  }
  if (parts.length !== 1) return null;
  const match = (Object.keys(PAGE_SLUGS) as Array<keyof typeof PAGE_SLUGS>).find(
    (id) => PAGE_SLUGS[id] === parts[0] && id !== 'home',
  );
  return match ? { locale, page: match } : null;
}

export function redirectTarget(pathname: string): string | null {
  const clean = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const english = clean.startsWith('/en/');
  const key = english ? clean.slice(3) : clean;
  const target = REDIRECTS[key];
  if (!target) return null;
  return english ? `/en${target}` : target;
}
