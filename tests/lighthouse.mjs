/*
 * Lighthouse run for mobile and desktop against a URL (default: the live site), using the
 * Chromium that Playwright installed. Prints the four category scores. Usage:
 * node tests/lighthouse.mjs [url].
 */
import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'https://skyboard.dawidolko.pl/';
const chrome = await launch({
  chromePath: chromium.executablePath(),
  chromeFlags: ['--headless=new', '--no-sandbox'],
});
try {
  for (const preset of ['mobile', 'desktop']) {
    const config =
      preset === 'desktop'
        ? (await import('lighthouse/core/config/desktop-config.js')).default
        : undefined;
    const { lhr } = await lighthouse(
      url,
      { port: chrome.port, output: 'json', logLevel: 'error' },
      config,
    );
    const scores = Object.fromEntries(
      Object.entries(lhr.categories).map(([key, value]) => [key, Math.round(value.score * 100)]),
    );
    console.log(
      preset,
      url,
      JSON.stringify(scores),
      `LCP ${lhr.audits['largest-contentful-paint'].displayValue} CLS ${lhr.audits['cumulative-layout-shift'].displayValue} TBT ${lhr.audits['total-blocking-time'].displayValue}`,
    );
  }
} finally {
  await chrome.kill();
}
