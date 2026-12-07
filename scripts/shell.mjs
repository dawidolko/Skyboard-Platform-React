/*
 * Fills the built index.html with one page's values: language, title, description, canonical
 * and hreflang addresses, Open Graph and Twitter text, the JSON-LD block, the prerendered body,
 * the photo preload, the web app manifest of the page's language and the Content-Security-Policy
 * meta. Every replacement is a function, so "$&", "$'", "$`" or "$1" inside a value or the
 * rendered markup stays literal text instead of being read as a replacement pattern.
 */

export const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const setAttribute = (html, pattern, value) =>
  html.replace(pattern, (_, before, after) => `${before}${value}${after}`);

export function fillShell(template, page) {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  let html = template
    .replace('<html lang="pl"', () => `<html lang="${page.locale}"`)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${title}</title>`);
  html = setAttribute(html, /(<meta\s+name="description"\s+content=")[^"]*(")/, description);
  html = setAttribute(html, /(<link rel="canonical" href=")[^"]*(")/, page.url);
  html = setAttribute(html, /(<link rel="alternate" hreflang="pl" href=")[^"]*(")/, page.plUrl);
  html = setAttribute(html, /(<link rel="alternate" hreflang="en" href=")[^"]*(")/, page.enUrl);
  html = setAttribute(
    html,
    /(<link rel="alternate" hreflang="x-default" href=")[^"]*(")/,
    page.plUrl,
  );
  html = setAttribute(
    html,
    /(<meta property="og:locale" content=")[^"]*(")/,
    page.locale === 'pl' ? 'pl_PL' : 'en_GB',
  );
  html = setAttribute(html, /(<meta property="og:title"\s+content=")[^"]*(")/, title);
  html = setAttribute(html, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, description);
  html = setAttribute(html, /(<meta property="og:url" content=")[^"]*(")/, page.url);
  html = setAttribute(html, /(<meta name="twitter:title"\s+content=")[^"]*(")/, title);
  html = setAttribute(
    html,
    /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/,
    description,
  );
  html = setAttribute(
    html,
    /(<link rel="manifest" href=")[^"]*(")/,
    page.locale === 'en' ? '/manifest-en.webmanifest' : '/manifest.webmanifest',
  );
  return html
    .replace('<!--skyboard:jsonld-->', () => page.jsonLd)
    .replace('<div id="root"></div>', () => `<div id="root">${page.body}</div>`)
    .replace('<link\n      rel="preload"', () => `${page.preload}<link\n      rel="preload"`)
    .replace(
      '<meta name="referrer"',
      () =>
        `<meta http-equiv="Content-Security-Policy" content="${page.csp}" />\n    <meta name="referrer"`,
    );
}

export function replaceRoot(html, body) {
  return html.replace(
    /<div id="root">[\s\S]*?<\/div>\s*<noscript>/,
    () => `<div id="root">${body}</div>\n    <noscript>`,
  );
}
