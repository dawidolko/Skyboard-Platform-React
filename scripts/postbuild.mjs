/*
 * Post-build step for the static site: writes one HTML page per route and language with the
 * page prerendered into #root by the SSR bundle in dist-ssr/ (headings, text and links, so
 * search engines and slow devices get the content before the script runs), its title,
 * description, canonical, hreflang, Open Graph and JSON-LD (the BreadcrumbList is read from the
 * visible trail, the FAQ from the visible questions), tiny redirect pages for old Polish paths,
 * a 404 page, sitemap.xml, and a Content-Security-Policy meta with the hash of the inline theme
 * script. Also copies CNAME so GitHub Pages keeps the custom domain.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serializeJsonLd } from './json-ld.mjs';

const SITE = 'https://skyboard.dawidolko.pl';
const dist = resolve('dist');
const table = JSON.parse(readFileSync(resolve('src/lib/routes.json'), 'utf8'));
const lang = {
  pl: JSON.parse(readFileSync(resolve('lang/pl.json'), 'utf8')),
  en: JSON.parse(readFileSync(resolve('lang/en.json'), 'utf8')),
};
const polish = JSON.parse(readFileSync(resolve('data/names-pl.json'), 'utf8')).airports;
const airports = JSON.parse(readFileSync(resolve('data/airports.json'), 'utf8')).airports.map(
  (airport) => ({
    ...airport,
    namePl: polish[airport.icao]?.name ?? null,
    cityPl: polish[airport.icao]?.city ?? null,
  }),
);
const { render, metaText } = await import(
  pathToFileURL(resolve('dist-ssr/entry-prerender.js')).href
);
const summary = JSON.parse(readFileSync(resolve('data/summary.json'), 'utf8'));
const template = readFileSync(resolve(dist, 'index.html'), 'utf8');

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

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

const decodeHtml = (value) =>
  value
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();

function visibleTrail(body, url) {
  const nav = body.match(/<nav[^>]*class="breadcrumb"[^>]*>([\s\S]*?)<\/nav>/);
  if (!nav) return [];
  return [...nav[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, item]) => {
    const href = item.match(/href="([^"]+)"/)?.[1];
    return { name: decodeHtml(item), item: href ? `${SITE}${href}` : url };
  });
}

function jsonLd(page, locale, meta, url, airport, body) {
  const author = {
    '@type': 'Person',
    '@id': 'https://dawidolko.pl/#person',
    name: 'Dawid Olko',
    url: 'https://dawidolko.pl',
  };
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
    graph.push({
      ...author,
      jobTitle: 'Fullstack / AI Developer',
      sameAs: [
        'https://github.com/dawidolko',
        'https://github.com/dawidolko/Skyboard-Platform-React',
      ],
    });
    const questions = [1, 2, 3]
      .map((n) => ({ q: lang[locale][`faq.q${n}`], a: lang[locale][`faq.a${n}`] }))
      .filter(({ q }) => body.includes(escapeHtml(q)));
    if (questions.length) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: questions.map(({ q, a }) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      });
    }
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
      name: locale === 'pl' && airport.namePl ? airport.namePl : airport.name,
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
  const trail = page === 'home' ? [] : visibleTrail(body, url);
  if (trail.length) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        ...crumb,
      })),
    });
  }
  const json = serializeJsonLd({ '@context': 'https://schema.org', '@graph': graph });
  return `<script type="application/ld+json">${json}</script>`;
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

async function shell({ page, locale, slug, airport }) {
  const meta = metaText(locale, page, airport);
  const body = await render(pathFor(locale, slug));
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
    .replace('<!--skyboard:jsonld-->', jsonLd(page, locale, meta, url, airport, body))
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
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
  write(`${path}index.html`, await shell(entry));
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

const notFound = (await shell({ page: 'home', locale: 'pl', slug: '' }))
  .replace(
    /<div id="root">[\s\S]*?<\/div>\s*<noscript>/,
    `<div id="root">${await render('/404/')}</div>\n    <noscript>`,
  )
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
