/*
 * React 19 + TanStack Query bootstrap for Skyboard. Resolves the route from the address, sends
 * old Polish paths and the former #anchor links to their English pages, and renders the shell.
 * Over a prerendered page it first loads that page's code and snapshots, so the first render
 * replaces the static markup with the same markup in one step instead of a loading state.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, preloadPage, resolveRedirect } from './App';
import { prefetchPage } from './lib/data';
import { useLocationKey } from './lib/router';
import { parsePath } from './lib/routes';
import './styles/fonts.css';
import './styles/skyboard.css';

const LEGACY_HASHES: Record<string, string> = {
  '#board': '/board/',
  '#weather': '/weather/',
  '#map': '/map/',
  '#follow': '/board/#follow',
  '#support': '/support/',
};

function legacyTarget(): string | null {
  const { pathname, hash } = window.location;
  if (pathname !== '/' || !LEGACY_HASHES[hash]) return null;
  return LEGACY_HASHES[hash];
}

const moved = resolveRedirect(window.location.pathname) ?? legacyTarget();
if (moved) {
  window.location.replace(`${moved}${window.location.search}`);
}

const queryClient = new QueryClient();

function Root() {
  useLocationKey();
  return <App route={parsePath(window.location.pathname)} />;
}

async function start(root: HTMLElement) {
  if (root.hasChildNodes()) {
    const route = parsePath(window.location.pathname);
    await Promise.all([preloadPage(route?.page), prefetchPage(queryClient, route?.page)]).catch(
      () => undefined,
    );
  }
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <Root />
      </QueryClientProvider>
    </StrictMode>,
  );
}

const root = document.getElementById('root');
if (root && !moved) void start(root);
