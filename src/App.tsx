/*
 * Skyboard application shell: theme, header with the mobile drawer, the routed page with a
 * fade transition and focus handling, and the footer. Pages load on demand.
 */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { useAirports } from './lib/data';
import { t } from './lib/i18n';
import { applyMeta } from './lib/meta';
import { RouteProvider, useLocationKey } from './lib/router';
import { redirectTarget, type ParsedPath } from './lib/routes';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const BoardPage = lazy(() => import('./pages/BoardPage').then((m) => ({ default: m.BoardPage })));
const AirportsPage = lazy(() =>
  import('./pages/AirportsPage').then((m) => ({ default: m.AirportsPage })),
);
const AirportPage = lazy(() =>
  import('./pages/AirportPage').then((m) => ({ default: m.AirportPage })),
);
const WeatherPage = lazy(() =>
  import('./pages/WeatherPage').then((m) => ({ default: m.WeatherPage })),
);
const MapPage = lazy(() => import('./pages/MapPage').then((m) => ({ default: m.MapPage })));
const SourcesPage = lazy(() =>
  import('./pages/SourcesPage').then((m) => ({ default: m.SourcesPage })),
);
const SupportPage = lazy(() =>
  import('./pages/SupportPage').then((m) => ({ default: m.SupportPage })),
);
const AccessibilityPage = lazy(() =>
  import('./pages/AccessibilityPage').then((m) => ({ default: m.AccessibilityPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

function initialTheme(): 'dark' | 'light' {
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
  switch (route?.page) {
    case 'home':
      return <HomePage />;
    case 'board':
      return <BoardPage />;
    case 'airports':
      return <AirportsPage />;
    case 'airport':
      return <AirportPage icao={route.icao ?? ''} />;
    case 'weather':
      return <WeatherPage />;
    case 'map':
      return <MapPage />;
    case 'sources':
      return <SourcesPage />;
    case 'support':
      return <SupportPage />;
    case 'accessibility':
      return <AccessibilityPage />;
    default:
      return <NotFoundPage />;
  }
}

export function App({ route }: { route: ParsedPath | null }) {
  const fallback: ParsedPath = route ?? {
    locale: window.location.pathname.startsWith('/en/') ? 'en' : 'pl',
    page: 'home',
  };
  const [theme, setTheme] = useState<'dark' | 'light'>(initialTheme);
  const [menuOpen, setMenuOpen] = useState(false);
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
      {route ? <MetaEffect route={route} /> : null}
      <a className="skip-link" href="#main">
        {t(locale, 'nav.skip')}
      </a>
      <Header theme={theme} onTheme={toggleTheme} onMenu={setMenuOpen} />
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        inert={menuOpen}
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
      <div inert={menuOpen}>
        <Footer />
      </div>
    </RouteProvider>
  );
}

export function resolveRedirect(pathname: string): string | null {
  return redirectTarget(pathname);
}
