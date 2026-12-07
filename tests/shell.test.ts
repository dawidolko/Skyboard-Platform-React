/*
 * Unit tests for the page shell filler in scripts/shell.mjs: replacement patterns such as "$&",
 * "$'", "$`" and "$1" inside a title, the JSON-LD or the prerendered body come out literally,
 * and every value lands in its place, the manifest of the page language included.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { escapeHtml, fillShell, replaceRoot } from '../scripts/shell.mjs';

const template = readFileSync('index.html', 'utf8');
const tricky = "A $& B $' C $` D $1 E $$";

describe('fillShell', () => {
  const html = fillShell(template, {
    locale: 'en',
    title: `Title ${tricky}`,
    description: `Description ${tricky}`,
    url: 'https://skyboard.dawidolko.pl/en/',
    plUrl: 'https://skyboard.dawidolko.pl/',
    enUrl: 'https://skyboard.dawidolko.pl/en/',
    jsonLd: `<script type="application/ld+json">{"name":"${tricky}"}</script>`,
    body: `<main><h1>${tricky}</h1></main>`,
    preload: '',
    csp: "default-src 'self'",
  });

  it('keeps replacement patterns in values literal', () => {
    expect(html).toContain(`<title>Title ${escapeHtml(tricky)}</title>`);
    expect(html).toContain(`<meta property="og:title" content="Title ${escapeHtml(tricky)}"`);
    expect(html).toContain(`{"name":"${tricky}"}`);
    expect(html).toContain(`<div id="root"><main><h1>${tricky}</h1></main></div>`);
    expect(html.match(/<title>/g)).toHaveLength(1);
  });

  it('fills the language, canonical and CSP', () => {
    expect(html).toContain('<html lang="en"');
    expect(html).toContain('<link rel="canonical" href="https://skyboard.dawidolko.pl/en/"');
    expect(html).toContain(`content="default-src 'self'"`);
  });

  it('links the manifest of the page language', () => {
    expect(html).toContain('<link rel="manifest" href="/manifest-en.webmanifest" />');
  });

  it('replaces a rendered root body literally', () => {
    expect(replaceRoot(html, `<p>${tricky}</p>`)).toContain(
      `<div id="root"><p>${tricky}</p></div>`,
    );
  });
});
