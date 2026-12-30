/*
 * Skyboard application shell: theme, header with the mobile drawer, the routed page with a
 * fade transition and focus handling, and the footer. Pages load on demand; preloadPage loads
 * one ahead so it renders without the loading fallback (the prerender and the first paint over
 * a prerendered page use it).
 */
import { CSPProvider } from '@base-ui/react/csp-provider';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { useAirports } from './lib/data';
import { t } from './lib/i18n';
import { applyMeta } from './lib/meta';
import { RouteProvider, useLocationKey } from './lib/router';
import { redirectTarget, type PageId, type ParsedPath } from './lib/routes';

type PageModule = ComponentType<{ icao?: string }>;
type PageKey = PageId | 'notFound';

const LOADERS: Record<PageKey, () => Promise<PageModule>> = {
  home: () => import('./pages/HomePage').then((m) => m.HomePage),
  board: () => import('./pages/BoardPage').then((m) => m.BoardPage),
  airports: () => import('./pages/AirportsPage').then((m) => m.AirportsPage),
  airport: () => import('./pages/AirportPage').then((m) => m.AirportPage as PageModule),
  weather: () => import('./pages/WeatherPage').then((m) => m.WeatherPage),
  map: () => import('./pages/MapPage').then((m) => m.MapPage),
  sources: () => import('./pages/SourcesPage').then((m) => m.SourcesPage),
  support: () => import('./pages/SupportPage').then((m) => m.SupportPage),
  accessibility: () => import('./pages/AccessibilityPage').then((m) => m.AccessibilityPage),
  notFound: () => import('./pages/NotFoundPage').then((m) => m.NotFoundPage),
};

const LAZY = Object.fromEntries(
  Object.entries(LOADERS).map(([key, load]) => [
    key,
    lazy(() => load().then((component) => ({ default: component }))),
  ]),
) as unknown as Record<PageKey, PageModule>;

const loaded: Partial<Record<PageKey, PageModule>> = {};

export async function preloadPage(page: PageId | undefined): Promise<void> {
  const key: PageKey = page ?? 'notFound';
  loaded[key] = await LOADERS[key]();
}

function initialTheme(): 'dark' | 'light' {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function MetaEffect({ route }: { route: ParsedPath }) {
  const airports = useAirports();
  const airport =
    route.page === 'airport'
      ? airports.data?.airports.find((a) => a.icao === route.icao)
      : undefined;
  useEffect(() => {
    if (route.page === 'airport' && !airport) return;
    applyMeta({ locale: route.locale, page: route.page, icao: route.icao, airport });
  }, [route.locale, route.page, route.icao, airport]);
  return null;
}

function Page({ route }: { route: ParsedPath | null }) {
  const key: PageKey = route?.page ?? 'notFound';
  const Component = loaded[key] ?? LAZY[key];
  return key === 'airport' ? <Component icao={route?.icao ?? ''} /> : <Component />;
}

export function App({ route }: { route: ParsedPath | null }) {
  const fallback: ParsedPath = route ?? {
    locale:
      typeof window !== 'undefined' && window.location.pathname.startsWith('/en/') ? 'en' : 'pl',
    page: 'home',
  };
  const [theme, setTheme] = useState<'dark' | 'light'>(initialTheme);
  const pathname = useLocationKey().split('?')[0];
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const lastPath = useRef(pathname);
  const animate = useRef(false);
  if (lastPath.current !== pathname) {
    lastPath.current = pathname;
    animate.current = true;
  }
  const { locale } = fallback;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('skyboard-theme', theme);
    } catch {
      return;
    }
  }, [theme]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  const toggleTheme = useCallback(
    () => setTheme((value) => (value === 'dark' ? 'light' : 'dark')),
    [],
  );

  return (
    <RouteProvider route={fallback}>
      <CSPProvider disableStyleElements>
        {route ? <MetaEffect route={route} /> : null}
        <a className="skip-link" href="#main">
          {t(locale, 'nav.skip')}
        </a>
        <Header theme={theme} onTheme={toggleTheme} />
        <main
          id="main"
          ref={main}
          tabIndex={-1}
          key={pathname}
          className={animate.current ? 'page-enter' : undefined}
        >
          <Suspense
            fallback={
              <div className="container page" aria-busy="true">
                <p role="status">{t(locale, 'common.loading')}</p>
              </div>
            }
          >
            <Page route={route} />
          </Suspense>
        </main>
        <Footer />
      </CSPProvider>
    </RouteProvider>
  );
}

export function resolveRedirect(pathname: string): string | null {
  return redirectTarget(pathname);
}
