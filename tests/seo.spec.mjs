/*
 * Search checks on the built dist/ output, no browser needed: every sitemap page is prerendered
 * (one h1 in the static HTML, no loading placeholder), has a unique title with the brand at the
 * end and a description inside their length ranges (airport pages, whose names vary, get a
 * little slack), a self-referencing canonical, no noindex, Open Graph tags with an absolute
 * image, and JSON-LD that parses with the schema.org context and holds no raw "<", with a
 * BreadcrumbList on inner pages that matches the visible trail and FAQPage questions that are
 * shown on the page. Runs in `npm run verify` after the build.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SITE = 'https://skyboard.dawidolko.pl';
const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
const paths = [...sitemap.matchAll(/<loc>https:\/\/skyboard\.dawidolko\.pl([^<]*)<\/loc>/g)].map(
  (match) => match[1],
);
const decode = (text) =>
  text
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
const meta = (html, key) => {
  const tag = html.match(new RegExp(`<meta\\s+(?:name|property)="${key}"\\s+content="([^"]*)"`));
  return tag ? decode(tag[1]) : null;
};

const failures = [];
const fail = (message) => failures.push(message);
const titles = new Map();
const types = new Map();

for (const path of paths) {
  const html = readFileSync(`dist${path}index.html`, 'utf8');
  const airport = /\/airports\/[a-z0-9]{4}\/$/.test(path);
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const [titleMin, titleMax, descriptionMin] = airport ? [30, 80, 130] : [50, 60, 140];
  if (title.length < titleMin || title.length > titleMax || !title.endsWith('| Skyboard'))
    fail(`${path} title "${title}" (${title.length})`);
  const key = `${title}|${html.match(/<html lang="(\w+)"/)?.[1]}`;
  titles.set(key, [...(titles.get(key) ?? []), path]);
  const description = meta(html, 'description') ?? '';
  if (description.length < descriptionMin || description.length > 160)
    fail(`${path} description is ${description.length} chars`);
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) fail(`${path} has ${h1} h1 elements in the static HTML`);
  if (html.includes('aria-busy="true"')) fail(`${path} was prerendered in its loading state`);
  if (!html.includes(`<link rel="canonical" href="${SITE}${path}"`))
    fail(`${path} canonical is not self-referencing`);
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) fail(`${path} is noindex`);
  for (const property of ['og:title', 'og:description', 'og:url', 'og:type', 'og:locale'])
    if (!meta(html, property)) fail(`${path} has no ${property}`);
  if (!meta(html, 'og:image')?.startsWith(`${SITE}/`)) fail(`${path} og:image is not absolute`);
  const scripts = [
    ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  ].map((match) => match[1]);
  if (scripts.length !== 1) fail(`${path} has ${scripts.length} JSON-LD blocks`);
  let graph = [];
  for (const raw of scripts) {
    if (raw.includes('<')) fail(`${path} JSON-LD holds a raw "<"`);
    try {
      const data = JSON.parse(raw);
      if (data['@context'] !== 'https://schema.org') fail(`${path} JSON-LD context`);
      graph = data['@graph'] ?? [data];
    } catch (error) {
      fail(`${path} JSON-LD does not parse: ${error.message}`);
    }
  }
  for (const item of graph) types.set(item['@type'], (types.get(item['@type']) ?? 0) + 1);
  const crumbs = graph.find((item) => item['@type'] === 'BreadcrumbList');
  const home = path === '/' || path === '/en/';
  if (!home && !crumbs) fail(`${path} has no BreadcrumbList`);
  if (crumbs) {
    const nav = html.match(/<nav[^>]*class="breadcrumb"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
    const visible = [...nav.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((match) =>
      decode(match[1]),
    );
    const names = crumbs.itemListElement.map((entry) => entry.name);
    if (names.join('|') !== visible.join('|'))
      fail(`${path} BreadcrumbList ${names.join(' > ')} is not the visible trail`);
    if (crumbs.itemListElement.at(-1)?.item !== `${SITE}${path}`)
      fail(`${path} breadcrumb does not end at the page`);
  }
  const faq = graph.find((item) => item['@type'] === 'FAQPage');
  if (home && !faq) fail(`${path} has no FAQPage`);
  for (const question of faq?.mainEntity ?? []) {
    if (!decode(html).includes(question.name))
      fail(`${path} FAQ question "${question.name}" is not on the page`);
  }
}
for (const [key, list] of titles)
  if (list.length > 1) fail(`title "${key}" is shared by ${list.join(', ')}`);

console.log(
  `seo: ${paths.length} pages; JSON-LD ${[...types].map(([type, count]) => `${type} ${count}`).join(', ')}`,
);
for (const message of failures.slice(0, 40)) console.log(`FAIL ${message}`);
assert.equal(failures.length, 0, `${failures.length} search check failure(s)`);
console.log('PASS seo');
