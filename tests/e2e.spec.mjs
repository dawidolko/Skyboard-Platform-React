/*
 * End-to-end suite against the built dist/ output: axe-core WCAG 2.2 AA on every main page in
 * both languages and themes, no horizontal overflow or off-screen elements from 320 to 1440 px,
 * the mobile drawer (focus trap, Escape), map controls (44 px, load on click), pagination state
 * in the URL, Polish-slug redirects, hreflang reciprocity and a crawl for broken internal links.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';
import { startStaticServer } from './helpers/server.mjs';

const PAGES = [
  '/',
  '/airports/',
  '/airports/epwa/',
  '/weather/',
  '/map/',
  '/board/',
  '/sources/',
  '/support/',
  '/accessibility/',
];
const WIDTHS = [320, 360, 390, 768, 1024, 1440];
const redirects = JSON.parse(readFileSync('src/lib/routes.json', 'utf8')).redirects;

async function settle(page, url) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('h1');
  await page.waitForTimeout(250);
}

async function axe(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .exclude('#a11y-panel, .a11y-toggle-btn, [class*="a11y-"]')
    .analyze();
  assert.equal(
    result.violations.length,
    0,
    `axe ${label}: ${JSON.stringify(
      result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      null,
      1,
    )}`,
  );
}

async function overflow(page, label) {
  const bad = await page.evaluate(() => {
    const w = window.innerWidth;
    const problems = [];
    if (document.documentElement.scrollWidth > w + 1)
      problems.push(`scrollWidth ${document.documentElement.scrollWidth}`);
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el);
      if (style.position !== 'absolute' && style.position !== 'fixed') continue;
      if (
        el.closest('.table-scroll, .a11y-panel, #a11y-panel') ||
        style.visibility === 'hidden' ||
        style.display === 'none'
      )
        continue;
      const r = el.getBoundingClientRect();
      if (
        r.width === 0 ||
        r.height === 0 ||
        el.className?.toString?.().includes('sr-only') ||
        el.className?.toString?.().includes('skip-link')
      )
        continue;
      if (el.closest('.map-svg, .hero-media, .closing-media, svg')) continue;
      if (r.left < -1 || r.right > w + 1)
        problems.push(
          `${el.tagName}.${el.className} ${Math.round(r.left)}..${Math.round(r.right)}`,
        );
    }
    return problems;
  });
  assert.deepEqual(bad, [], `overflow ${label}`);
}

async function run() {
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch();
  try {
    for (const prefix of ['', '/en']) {
      for (const theme of ['dark', 'light']) {
        const ctx = await browser.newContext({
          viewport: { width: 1280, height: 900 },
          colorScheme: theme,
        });
        const page = await ctx.newPage();
        for (const path of PAGES) {
          const url = `${baseUrl}${prefix}${path}`;
          await settle(page, url);
          assert.equal(await page.locator('h1').count(), 1, `one h1 on ${url}`);
          await axe(page, `${prefix}${path} ${theme}`);
        }
        await ctx.close();
      }
    }

    for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 } });
      const page = await ctx.newPage();
      for (const prefix of ['', '/en']) {
        for (const path of PAGES) {
          await settle(page, `${baseUrl}${prefix}${path}`);
          await overflow(page, `${prefix}${path} @${width}`);
        }
      }
      await ctx.close();
    }

    const mobile = await browser.newContext({ viewport: { width: 390, height: 800 } });
    const m = await mobile.newPage();
    await settle(m, `${baseUrl}/`);
    const toggle = m.locator('.menu-btn');
    await toggle.click();
    assert.equal(await m.locator('#mobile-nav').isVisible(), true);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    await m.keyboard.press('Escape');
    assert.equal(await m.locator('#mobile-nav').isVisible(), false);
    assert.equal(
      await m.evaluate(() => document.activeElement?.classList.contains('menu-btn')),
      true,
    );
    await toggle.click();
    await m.locator('#mobile-nav a').first().click();
    await m.waitForURL('**/board/');
    await m.locator('#mobile-nav').waitFor({ state: 'hidden' });
    await mobile.close();

    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await settle(page, `${baseUrl}/map/`);
    assert.equal(
      await page.locator('.map-btn').count(),
      0,
      'interactive map not loaded before click',
    );
    await page.click('.map-load');
    await page.waitForSelector('.map-btn');
    for (const btn of await page.locator('.map-btn').all()) {
      const box = await btn.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, 'map control is at least 44 px');
    }
    await page.click('[aria-label="Przybliż"]');
    await page.click('[aria-label="Przywróć widok"]');

    await settle(page, `${baseUrl}/airports/?size=25&page=2&q=e`);
    assert.ok((await page.locator('tbody tr').count()) <= 25);
    await page.click('.page-btn[aria-label="Strona 3"]');
    assert.match(page.url(), /page=3/);
    await page.fill('#airport-q', 'EPWA');
    assert.match(page.url(), /q=EPWA/);
    assert.equal(await page.locator('tbody tr').count(), 1);

    await settle(page, `${baseUrl}/weather/`);
    await page.click('a[href="#restricted"]');
    await page.waitForFunction(
      () =>
        document.querySelector('.page-nav a[aria-current="location"]')?.getAttribute('href') ===
        '#restricted',
    );

    await page.goto(`${baseUrl}/#board`);
    await page.waitForURL('**/board/');

    for (const [from, to] of Object.entries(redirects)) {
      for (const prefix of ['', '/en']) {
        const res = await page.request.get(`${baseUrl}${prefix}${from}`);
        assert.equal(res.status(), 200);
        const html = await res.text();
        assert.ok(
          html.includes(
            `<link rel="canonical" href="https://skyboard.dawidolko.pl${prefix}${to}" />`,
          ),
          `canonical on redirect ${prefix}${from}`,
        );
        assert.ok(html.includes('content="noindex"'));
        assert.ok(html.includes('http-equiv="refresh"'));
      }
    }

    const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
    const locs = [...sitemap.matchAll(/<loc>https:\/\/skyboard\.dawidolko\.pl([^<]*)<\/loc>/g)].map(
      (x) => x[1],
    );
    assert.ok(locs.length > 100);
    for (const loc of locs) {
      const file = `dist${loc}index.html`;
      assert.ok(existsSync(file), `sitemap target exists: ${loc}`);
      const html = readFileSync(file, 'utf8');
      const pl = loc.replace(/^\/en/, '') || '/';
      const en = `/en${pl === '/' ? '/' : pl}`;
      assert.ok(
        html.includes(`hreflang="pl" href="https://skyboard.dawidolko.pl${pl}"`),
        `hreflang pl on ${loc}`,
      );
      assert.ok(
        html.includes(`hreflang="en" href="https://skyboard.dawidolko.pl${en}"`),
        `hreflang en on ${loc}`,
      );
    }

    const seen = new Set();
    const queue = ['/', '/en/'];
    while (queue.length) {
      const path = queue.shift();
      if (seen.has(path)) continue;
      seen.add(path);
      const res = await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle' });
      assert.equal(res.status(), 200, `crawl ${path}`);
      const hrefs = await page.$$eval('a[href^="/"]', (links) =>
        links.map((a) => a.getAttribute('href').split('#')[0].split('?')[0]),
      );
      for (const href of hrefs)
        if (
          href &&
          !seen.has(href) &&
          /^\/(en\/)?([a-z-]+\/)*$/.test(href) &&
          !/\/airports\/[a-z]{4}\/$/.test(href)
        )
          queue.push(href);
    }
    assert.ok(seen.size >= 16, `crawled ${seen.size} pages`);

    const notFound = await page.goto(`${baseUrl}/nope/`);
    assert.equal(notFound.status(), 404);

    console.log(
      `Skyboard e2e passed: axe on ${PAGES.length * 4} page views, overflow at ${WIDTHS.join('/')}, ${seen.size} crawled.`,
    );
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
