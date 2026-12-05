/*
 * Unit tests for the JSON-LD serialiser in scripts/json-ld.mjs: markup in a
 * data value cannot close the script tag, and the output parses back to the
 * same object.
 */
import { describe, expect, it } from 'vitest';
import { serializeJsonLd } from '../scripts/json-ld.mjs';

const crumbs = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: '</script><script>alert(1)</script> & <!-- \u2028 \u2029',
      item: 'https://skyboard.dawidolko.pl/airports/epwa/',
    },
  ],
};

describe('serializeJsonLd', () => {
  it('keeps a breadcrumb name from closing the script tag', () => {
    const out = serializeJsonLd(crumbs);
    expect(out).not.toMatch(/<\/script/i);
    expect(out).not.toMatch(/[<>&\u2028\u2029]/);
  });

  it('parses back to the same object', () => {
    expect(JSON.parse(serializeJsonLd(crumbs))).toEqual(crumbs);
  });
});
