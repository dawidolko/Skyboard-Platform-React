/*
 * Unit tests for the route table: English slugs in both languages, path round trips, airport
 * paths and the redirect lookup from old Polish slugs.
 */
import { describe, expect, it } from 'vitest';
import { buildPath, parsePath, redirectTarget } from '../src/lib/routes';

describe('Skyboard routes', () => {
  it('builds the same English slug under both locales', () => {
    expect(buildPath('pl', 'airports')).toBe('/airports/');
    expect(buildPath('en', 'airports')).toBe('/en/airports/');
    expect(buildPath('en', 'home')).toBe('/en/');
    expect(buildPath('pl', 'airport', 'EPWA')).toBe('/airports/epwa/');
  });

  it('parses paths back and rejects unknown ones', () => {
    expect(parsePath('/en/weather')).toEqual({ locale: 'en', page: 'weather' });
    expect(parsePath('/airports/epkk/')).toEqual({ locale: 'pl', page: 'airport', icao: 'EPKK' });
    expect(parsePath('/lotniska/')).toBeNull();
    expect(parsePath('/airports/x/')).toBeNull();
  });

  it('redirects old Polish slugs in both languages', () => {
    expect(redirectTarget('/mapa/')).toBe('/map/');
    expect(redirectTarget('/en/pogoda')).toBe('/en/weather/');
    expect(redirectTarget('/map/')).toBeNull();
  });
});
