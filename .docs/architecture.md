# Architecture

Every source is open and keyless. Scheduled Node jobs fetch them every three hours, validate each record and commit JSON snapshots into `data/`; the static React front end reads only those snapshots, so the browser never calls a third-party API and there is no server or Worker.

## Stack

- **Front end:** React 19 with Vite, TypeScript, TanStack Query
- **Map:** own SVG map from Natural Earth outlines (no tiles, no map library); the interactive part loads on click
- **Data jobs:** Node 24 scripts, scheduled GitHub Actions
- **Hosting:** GitHub Pages only
- **Prerender:** `vite build --ssr src/entry-prerender.tsx` builds a Node bundle into `dist-ssr/`; `scripts/postbuild.mjs` renders every route with its snapshots into the page's `#root`, so the static HTML carries the headings, text and links. In the browser `src/main.tsx` loads that page's code and snapshots first and then replaces the static markup with the same markup in one render (no hydration, so no mismatch warnings). Titles and descriptions come from `src/lib/metaText.ts` for both the build and the client.
