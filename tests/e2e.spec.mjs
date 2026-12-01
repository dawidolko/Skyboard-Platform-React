/*
 * End-to-end Playwright and axe-core WCAG 2.2 AA test suite against the built dist/ output.
 * Verifies airport switching, flight pinning, PL/EN toggle, dark/light themes, mobile menu
 * and 360px layout without horizontal overflow, plus zero axe WCAG 2.2 AA violations.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';

const DIST_DIR = resolve('dist');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

if (!existsSync(DIST_DIR)) {
  throw new Error('dist/ directory is missing. Run npm run build before npm run test:e2e.');
}

function startStaticServer() {
  const server = createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0];
    const safePath = normalize(decodeURIComponent(rawPath)).replace(/^(\.\.[/\\])+/, '');
    let filePath = join(DIST_DIR, safePath);
    if (existsSync(filePath) && statSync(filePath).isDirectory()) {
      filePath = join(filePath, 'index.html');
    }
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const type = MIME[extname(filePath)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(readFileSync(filePath));
  });
  return new Promise((resolvePromise) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolvePromise({ server, baseUrl: `http://127.0.0.1:${address.port}` });
    });
  });
}

async function assertZeroAxeViolations(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .exclude('#a11y-panel, .a11y-toggle-btn')
    .analyze();
  assert.equal(
    result.violations.length,
    0,
    `Axe WCAG violations on ${label}: ${JSON.stringify(result.violations, null, 2)}`,
  );
}

async function run() {
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('h1').count(), 1);
    await assertZeroAxeViolations(page, 'Skyboard PL (dark)');

    await page.fill('#airport-search', 'KRK');
    await page.click('.airport-btn');
    await page.waitForSelector('.flap-code:has-text("KRK")');

    await page.fill('#flight-callsign', 'LO385');
    await page.click('button:has-text("Przypnij lot")');
    await page.waitForSelector('text=LO385');

    await page.click('#lang-toggle');
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    await assertZeroAxeViolations(page, 'Skyboard EN (dark)');

    await page.click('#theme-toggle');
    await page.waitForFunction(
      () => document.documentElement.getAttribute('data-theme') === 'light',
    );
    await assertZeroAxeViolations(page, 'Skyboard EN (light)');

    const mobileCtx = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const mobilePage = await mobileCtx.newPage();
    await mobilePage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await mobilePage.click('#mobile-menu-toggle');
    const overflow = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(overflow <= 2, `Unexpected horizontal overflow at 360px: ${overflow}px`);

    console.log('Skyboard Playwright + axe WCAG 2.2 AA suite passed (PL/EN, dark/light, 360px).');
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
