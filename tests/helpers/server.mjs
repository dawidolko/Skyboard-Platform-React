/*
 * Static file server for the built dist/ folder, shared by the browser tests. Mirrors GitHub
 * Pages: a directory serves its index.html and an unknown path serves 404.html with status 404.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json',
};

export function startStaticServer(port = 0) {
  const root = resolve('dist');
  if (!existsSync(root)) {
    throw new Error('dist/ directory is missing. Run npm run build first.');
  }
  const server = createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0];
    const safePath = normalize(decodeURIComponent(rawPath)).replace(/^(\.\.[/\\])+/, '');
    let filePath = join(root, safePath);
    if (existsSync(filePath) && statSync(filePath).isDirectory()) {
      filePath = join(filePath, 'index.html');
    }
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404, { 'Content-Type': MIME['.html'] });
      res.end(readFileSync(join(root, '404.html')));
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
    res.end(readFileSync(filePath));
  });
  return new Promise((done) => {
    server.listen(port, '127.0.0.1', () => {
      done({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}
