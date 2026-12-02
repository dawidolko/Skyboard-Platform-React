# Architecture

The keyed sources sit behind a Cloudflare Worker that holds the keys as secrets, caches every answer and keeps the app inside each free tier. The React front end talks only to that Worker. Static airport data is built into `data/` by a scheduled job.

## Stack

- **Front end:** React 19 with Vite, TypeScript, TanStack Query
- **Edge API:** Hono on Cloudflare Workers (free plan), KV cache
- **Map:** own SVG map from Natural Earth outlines (no tiles, no map library); the interactive part loads on click
- **Data jobs:** Node 24 scripts, scheduled GitHub Actions
- **Hosting:** GitHub Pages for the front end, Cloudflare Workers for the API
