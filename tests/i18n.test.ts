/*
 * Unit tests verifying Polish/English dictionary parity and support constants for Skyboard.
 */
import { describe, expect, it } from 'vitest';
import en from '../lang/en.json';
import pl from '../lang/pl.json';
import { GITHUB_SPONSORS_URL, PATRONITE_URL, RELATED_AIRWISE_URL } from '../src/lib/support';

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe('Skyboard i18n and support invariants', () => {
  it('keeps identical keys and placeholders in lang/pl.json and lang/en.json', () => {
    const plKeys = Object.keys(pl).sort();
    const enKeys = Object.keys(en).sort();
    expect(plKeys).toEqual(enKeys);
    for (const key of enKeys) {
      const plVal = pl[key as keyof typeof pl];
      const enVal = en[key as keyof typeof en];
      expect(plVal.trim().length).toBeGreaterThan(0);
      expect(enVal.trim().length).toBeGreaterThan(0);
      expect(placeholders(plVal)).toEqual(placeholders(enVal));
    }
  });

  it('links GitHub Sponsors, Airwise and keeps PATRONITE_URL constant', () => {
    expect(GITHUB_SPONSORS_URL).toBe('https://github.com/sponsors/dawidolko');
    expect(RELATED_AIRWISE_URL).toBe('https://airwise.dawidolko.pl');
    expect(typeof PATRONITE_URL).toBe('string');
  });
});

describe('Skyboard i18n usage', () => {
  it('has a translation for every key used in the source and none unused', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : [path];
      });
    const source = walk('src')
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const used = new Set([...source.matchAll(/'([a-z0-9]+\.[A-Za-z0-9.]+)'/g)].map((m) => m[1]));
    const dynamic = /^(meta\.|cat\.|metar\.wx\.|metar\.cloud\.)/;
    const keys = Object.keys(en);
    for (const key of used) {
      if (
        /^[a-z0-9]+\.[A-Za-z0-9]+$/.test(key) &&
        !dynamic.test(key) &&
        key.split('.')[0] in groups(keys)
      ) {
        expect(keys, `missing key ${key}`).toContain(key);
      }
    }
    for (const key of keys.filter((k) => !dynamic.test(k))) {
      expect(source.includes(`'${key}'`) || source.includes(`"${key}"`), `unused key ${key}`).toBe(
        true,
      );
    }
  });
});

function groups(keys: string[]): Record<string, true> {
  return Object.fromEntries(keys.map((key) => [key.split('.')[0], true as const]));
}
