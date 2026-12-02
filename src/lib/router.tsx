/*
 * Minimal History API router for the static Skyboard site: a location store, an SPA link that
 * keeps modifier clicks native, navigation helpers and the locale/page context.
 */
import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { parsePath, type ParsedPath } from './routes';
import type { Locale } from './i18n';

const EVENT = 'skyboard:navigate';

function subscribe(callback: () => void): () => void {
  window.addEventListener(EVENT, callback);
  window.addEventListener('popstate', callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener('popstate', callback);
  };
}

function snapshot(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export function useLocationKey(): string {
  return useSyncExternalStore(subscribe, snapshot, () => '/');
}

export function navigate(to: string, options: { replace?: boolean } = {}): void {
  const url = new URL(to, window.location.origin);
  const samePath = url.pathname === window.location.pathname;
  if (options.replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
  window.dispatchEvent(new Event(EVENT));
  if (!samePath && !url.hash) window.scrollTo({ top: 0, behavior: 'auto' });
  if (url.hash) {
    const target = document.getElementById(url.hash.slice(1));
    if (target) target.scrollIntoView();
  }
}

export function useSearchParams(): [
  URLSearchParams,
  (updates: Record<string, string | null>) => void,
] {
  const key = useLocationKey();
  const params = new URLSearchParams(key.includes('?') ? key.slice(key.indexOf('?') + 1) : '');
  const update = useCallback((updates: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [name, value] of Object.entries(updates)) {
      if (value === null || value === '') next.delete(name);
      else next.set(name, value);
    }
    const query = next.toString();
    navigate(`${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`, {
      replace: true,
    });
  }, []);
  return [params, update];
}

const RouteContext = createContext<ParsedPath>({ locale: 'pl', page: 'home' });

export function RouteProvider({ route, children }: { route: ParsedPath; children: ReactNode }) {
  return <RouteContext.Provider value={route}>{children}</RouteContext.Provider>;
}

export function useRoute(): ParsedPath {
  return useContext(RouteContext);
}

export function useLocale(): Locale {
  return useContext(RouteContext).locale;
}

export function currentRoute(): ParsedPath | null {
  return parsePath(window.location.pathname);
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export function Link({ href, onClick, children, ...rest }: LinkProps) {
  const handle = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    event.preventDefault();
    navigate(href);
  };
  return (
    <a href={href} onClick={handle} {...rest}>
      {children}
    </a>
  );
}
