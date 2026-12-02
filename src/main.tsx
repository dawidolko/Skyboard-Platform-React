/*
 * React 19 + TanStack Query bootstrap for Skyboard. Resolves the route from the address, sends
 * old Polish paths and the former #anchor links to their English pages, and renders the shell.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, resolveRedirect } from './App';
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

const root = document.getElementById('root');
if (root && !moved) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <Root />
      </QueryClientProvider>
    </StrictMode>,
  );
}
