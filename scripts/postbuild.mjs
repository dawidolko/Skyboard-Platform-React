/*
 * Post-build step for the static site: writes one HTML shell per route and language (title,
 * description, canonical, hreflang, Open Graph and JSON-LD), tiny redirect pages for old Polish
 * paths, a 404 page, sitemap.xml, and a Content-Security-Policy meta with the hash of the inline
 * theme script. Also copies CNAME so GitHub Pages keeps the custom domain.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';

const SITE = 'https://skyboard.dawidolko.pl';
const dist = resolve('dist');
const table = JSON.parse(readFileSync(resolve('src/lib/routes.json'), 'utf8'));
const lang = {
  pl: JSON.parse(readFileSync(resolve('lang/pl.json'), 'utf8')),
  en: JSON.parse(readFileSync(resolve('lang/en.json'), 'utf8')),
};
const airports = JSON.parse(readFileSync(resolve('data/airports.json'), 'utf8')).airports;
const summary = JSON.parse(readFileSync(resolve('data/summary.json'), 'utf8'));
const template = readFileSync(resolve(dist, 'index.html'), 'utf8');

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const fill = (text, params = {}) =>
  text.replace(/\{(\w+)\}/g, (_, key) => (key in params ? params[key] : `{${key}}`));

function pathFor(locale, slug) {
  const prefix = locale === 'en' ? '/en' : '';
  return slug ? `${prefix}/${slug}/` : `${prefix}/`;
}

const inline = [...template.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const hashes = inline.map(
  (code) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
);
const csp = [
  "default-src 'self'",
  `script-src 'self' ${hashes.join(' ')}`,
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "manifest-src 'self'",
].join('; ');

function jsonLd(page, locale, meta, url, airport) {
  const author = { '@type': 'Person', name: 'Dawid Olko', url: 'https://dawidolko.pl' };
  const graph = [];
  if (page === 'home') {
    graph.push({
      '@type': 'WebSite',
      name: 'Skyboard',
      url: `${SITE}/`,
      inLanguage: ['pl', 'en'],
    });
    graph.push({
      '@type': 'WebApplication',
      name: 'Skyboard',
      url: `${SITE}/`,
      applicationCategory: 'TravelApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      author,
    });
  } else if (page === 'airports' || page === 'weather') {
    graph.push({
      '@type': 'Dataset',
      name: meta.title,
      description: meta.description,
      url,
      inLanguage: locale,
      isAccessibleForFree: true,
      license: 'https://creativecommons.org/publicdomain/zero/1.0/',
      dateModified: summary.updatedAt,
      creator: author,
      isBasedOn: ['https://ourairports.com/data/', 'https://aviationweather.gov/data/api/'],
    });
  } else if (page === 'airport' && airport) {
    graph.push({
      '@type': 'Airport',
      name: airport.name,
      iataCode: airport.iata,
      icaoCode: airport.icao,
      url,
      geo: { '@type': 'GeoCoordinates', latitude: airport.lat, longitude: airport.lon },
    });
  } else {
    graph.push({
      '@type': 'WebPage',
      name: meta.title,
      description: meta.description,
      url,
      inLanguage: locale,
    });
  }
  if (page !== 'home') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Skyboard',
          item: `${SITE}${pathFor(locale, '')}`,
        },
        { '@type': 'ListItem', position: 2, name: meta.title, item: url },
      ],
    });
  }
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
  return `<script type="application/ld+json">${json.replace(/</g, '\\u003c')}</script>`;
}

const HEAD_PHOTOS = {
  home: ['hero-wing', '100vw'],
  board: ['head-board', '(min-width: 76rem) 74rem, 100vw'],
  airports: ['head-apron', '(min-width: 76rem) 74rem, 100vw'],
  airport: ['head-tower', '(min-width: 76rem) 74rem, 100vw'],
  weather: ['head-clouds', '(min-width: 76rem) 74rem, 100vw'],
  map: ['head-night', '(min-width: 76rem) 74rem, 100vw'],
  sources: ['hero-wing', '(min-width: 76rem) 74rem, 100vw'],
  support: ['closing-wing', '(min-width: 76rem) 74rem, 100vw'],
};

function photoPreload(page) {
  const photo = HEAD_PHOTOS[page];
  if (!photo) return '';
  const [name, sizes] = photo;
  const set = [640, 1024, 1600].map((w) => `/img/${name}-${w}.avif ${w}w`).join(', ');
  return `<link rel="preload" as="image" type="image/avif" imagesrcset="${set}" imagesizes="${sizes}" fetchpriority="high" />\n    `;
}

function shell({ page, locale, slug, airport }) {
  const key = `meta.${page}`;
  const params = airport ? { name: airport.name, iata: airport.iata, city: airport.city } : {};
  const meta = {
    title: fill(lang[locale][`${key}.title`], params),
    description: fill(lang[locale][`${key}.description`], params),
  };
  const url = `${SITE}${pathFor(locale, slug)}`;
  const plUrl = `${SITE}${pathFor('pl', slug)}`;
  const enUrl = `${SITE}${pathFor('en', slug)}`;
  let html = template
    .replace('<html lang="pl"', `<html lang="${locale}"`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(meta.title)}</title>`)
    .replace(
      /(<meta\s+name="description"\s+content=")[^"]*(")/,
      `$1${escapeHtml(meta.description)}$2`,
    )
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<link rel="alternate" hreflang="pl" href=")[^"]*(")/, `$1${plUrl}$2`)
    .replace(/(<link rel="alternate" hreflang="en" href=")[^"]*(")/, `$1${enUrl}$2`)
    .replace(/(<link rel="alternate" hreflang="x-default" href=")[^"]*(")/, `$1${plUrl}$2`)
    .replace(
      /(<meta property="og:locale" content=")[^"]*(")/,
      `$1${locale === 'pl' ? 'pl_PL' : 'en_GB'}$2`,
    )
    .replace(/(<meta property="og:title"\s+content=")[^"]*(")/, `$1${escapeHtml(meta.title)}$2`)
    .replace(
      /(<meta\s+property="og:description"\s+content=")[^"]*(")/,
      `$1${escapeHtml(meta.description)}$2`,
    )
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta name="twitter:title"\s+content=")[^"]*(")/, `$1${escapeHtml(meta.title)}$2`)
    .replace(
      /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/,
      `$1${escapeHtml(meta.description)}$2`,
    )
    .replace('<!--skyboard:jsonld-->', jsonLd(page, locale, meta, url, airport))
    .replace('<link\n      rel="preload"', `${photoPreload(page)}<link\n      rel="preload"`)
    .replace(
      '<meta name="referrer"',
      `<meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <meta name="referrer"`,
    );
  return html;
}

function write(relative, content) {
  const target = resolve(dist, relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, 'utf8');
}

const entries = [];
for (const locale of ['pl', 'en']) {
  for (const [page, slug] of Object.entries(table.slugs)) {
    entries.push({ page, locale, slug });
  }
  for (const airport of airports) {
    entries.push({
      page: 'airport',
      locale,
      slug: `airports/${airport.icao.toLowerCase()}`,
      airport,
    });
  }
}

for (const entry of entries) {
  const path = pathFor(entry.locale, entry.slug).slice(1);
  write(`${path}index.html`, shell(entry));
}

function redirectPage(from, to) {
  const target = `${SITE}${to}`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Skyboard</title>
    <meta http-equiv="refresh" content="0; url=${target}" />
    <link rel="canonical" href="${target}" />
    <meta name="robots" content="noindex" />
  </head>
  <body>
    <p><a href="${target}">${target}</a></p>
  </body>
</html>
`;
}

for (const [from, to] of Object.entries(table.redirects)) {
  write(`${from.slice(1)}index.html`, redirectPage(from, to));
  write(`en${from}index.html`, redirectPage(`/en${from}`, `/en${to}`));
}

const notFound = shell({ page: 'home', locale: 'pl', slug: '' })
  .replace(/<title>[\s\S]*?<\/title>/, '<title>404 | Skyboard</title>')
  .replace(
    '<meta name="theme-color"',
    '<meta name="robots" content="noindex" />\n    <meta name="theme-color"',
  )
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
write('404.html', notFound);

const urls = entries
  .map(({ slug, locale }) => ({ slug, locale }))
  .map(({ slug, locale }) => {
    const loc = `${SITE}${pathFor(locale, slug)}`;
    return `  <url>
    <loc>${loc}</loc>
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE}${pathFor('pl', slug)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE}${pathFor('en', slug)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${pathFor('pl', slug)}" />
    <lastmod>${summary.updatedAt.slice(0, 10)}</lastmod>
  </url>`;
  });
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`,
);

if (!existsSync(resolve('CNAME'))) {
  throw new Error('CNAME file is missing at repository root.');
}
copyFileSync(resolve('CNAME'), resolve(dist, 'CNAME'));
console.log(
  `Wrote ${entries.length} pages, ${Object.keys(table.redirects).length * 2} redirects, sitemap and CSP.`,
);
