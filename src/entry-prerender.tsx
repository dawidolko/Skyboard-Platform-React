/*
 * Prerender entry, built for Node by `vite build --ssr` and called by scripts/postbuild.mjs:
 * renders one route of the app to HTML with every snapshot it needs already loaded, so the
 * static page carries the same headings, text and links the browser shows. The map outline is
 * read from public/ because there is no server to fetch it from. Also hands the build the same
 * page titles and descriptions the client sets.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToString } from 'react-dom/server';
import { App, preloadPage } from './App';
import { outlineQuery, prefetchPage } from './lib/data';
import { parsePath } from './lib/routes';

export { metaText } from './lib/metaText';

export async function render(pathname: string): Promise<string> {
  const route = parsePath(pathname);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(
    outlineQuery.queryKey,
    JSON.parse(readFileSync(resolve('public/geo/europe.json'), 'utf8')),
  );
  await Promise.all([preloadPage(route?.page), prefetchPage(client, route?.page)]);
  const html = renderToString(
    <QueryClientProvider client={client}>
      <App route={route} />
    </QueryClientProvider>,
  );
  client.clear();
  return html;
}
