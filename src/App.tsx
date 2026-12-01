/*
 * Main React 19 application for Skyboard: split-flap airport departures board,
 * sticky airport selector sidebar, mobile navigation drawer, live METAR weather,
 * OurAirports runway data, European airport map with table alternative, flight pinning,
 * TanStack Query Worker integration, Airwise link, and back-to-top footer control.
 */
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import airportsSnapshot from '../data/airports.json';
import weatherSnapshot from '../data/weather.json';
import { t, type Locale } from './lib/i18n';
import {
  GITHUB_REPO_URL,
  GITHUB_SPONSORS_URL,
  PATRONITE_URL,
  RELATED_AIRWISE_URL,
} from './lib/support';

interface Runway {
  ident: string;
  lengthM: number | null;
  widthM: number | null;
  surface: string | null;
}

interface Airport {
  icao: string;
  iata: string;
  name: string;
  city: string;
  country: string;
  type: string;
  lat: number;
  lon: number;
  elevationM: number | null;
  runways: Runway[];
}

interface Metar {
  icao: string;
  reportTime: string | null;
  tempC: number | null;
  dewpointC: number | null;
  windDir: number | null;
  windKt: number | null;
  visibility: string | number | null;
  qnhHpa: number | null;
  flightCategory: string | null;
  cover: string | null;
  rawOb: string | null;
}

interface BoardResponse {
  icao: string;
  status: 'ok' | 'not_connected' | 'error';
  departures?: Array<{
    number?: string;
    status?: string;
    movement?: {
      airport?: { iata?: string; name?: string };
      scheduledTime?: { local?: string };
      gate?: string;
    };
  }>;
  arrivals?: Array<{
    number?: string;
    status?: string;
    movement?: {
      airport?: { iata?: string; name?: string };
      scheduledTime?: { local?: string };
      gate?: string;
    };
  }>;
}

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ?? '';
const AIRPORTS = airportsSnapshot.airports as Airport[];
const METARS = weatherSnapshot.metars as Record<string, Metar>;

function initialLocale(): Locale {
  if (typeof window === 'undefined') return 'pl';
  const lang = new URLSearchParams(window.location.search).get('lang');
  if (lang === 'en' || lang === 'pl') return lang;
  return window.localStorage.getItem('skyboard-lang') === 'en' ? 'en' : 'pl';
}

function initialTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function categoryClass(cat: string | null | undefined): string {
  if (cat === 'VFR') return 'cat-pill cat-vfr';
  if (cat === 'MVFR') return 'cat-pill cat-mvfr';
  return 'cat-pill cat-ifr';
}

function projectEurope(lat: number, lon: number): { x: number; y: number } {
  const minLon = -12;
  const maxLon = 32;
  const minLat = 36;
  const maxLat = 64;
  const x = ((lon - minLon) / (maxLon - minLon)) * 600;
  const y = ((maxLat - lat) / (maxLat - minLat)) * 340;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

export function App() {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [theme, setTheme] = useState<'dark' | 'light'>(initialTheme);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [polandOnly, setPolandOnly] = useState(true);
  const [selectedIcao, setSelectedIcao] = useState('EPWA');
  const [tab, setTab] = useState<'departures' | 'arrivals'>('departures');
  const [flightInput, setFlightInput] = useState('');
  const [pinnedFlight, setPinnedFlight] = useState<string>(() =>
    typeof window === 'undefined' ? '' : (window.localStorage.getItem('skyboard-pinned') ?? ''),
  );

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = `${t(locale, 'app.name')} — ${t(locale, 'app.tagline')}`;
    window.localStorage.setItem('skyboard-lang', locale);
  }, [locale]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('skyboard-theme', theme);
  }, [theme]);

  const visibleAirports = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return AIRPORTS.filter((airport) => {
      if (polandOnly && airport.country !== 'PL') return false;
      if (!needle) return true;
      return `${airport.iata} ${airport.icao} ${airport.city} ${airport.name}`
        .toLowerCase()
        .includes(needle);
    });
  }, [search, polandOnly]);

  const selected = useMemo(
    () => AIRPORTS.find((a) => a.icao === selectedIcao) ?? AIRPORTS[0],
    [selectedIcao],
  );
  const metar = selected ? METARS[selected.icao] : undefined;

  const boardQuery = useQuery<BoardResponse>({
    queryKey: ['board', selected?.icao],
    enabled: Boolean(API_BASE && selected?.icao),
    staleTime: 60_000,
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/api/board/${selected.icao}`);
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as BoardResponse;
    },
  });

  const mapAirports = useMemo(
    () =>
      AIRPORTS.filter((a) => a.lat >= 36 && a.lat <= 64 && a.lon >= -12 && a.lon <= 32).slice(
        0,
        45,
      ),
    [],
  );

  function pinFlight(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = flightInput.trim().toUpperCase();
    if (!cleaned) return;
    setPinnedFlight(cleaned);
    window.localStorage.setItem('skyboard-pinned', cleaned);
    setFlightInput('');
  }

  function unpinFlight() {
    setPinnedFlight('');
    window.localStorage.removeItem('skyboard-pinned');
  }

  const flights =
    tab === 'departures' ? (boardQuery.data?.departures ?? []) : (boardQuery.data?.arrivals ?? []);

  return (
    <div id="top" className="shell">
      <a className="skip-link" href="#main">
        {t(locale, 'nav.skip')}
      </a>

      <header className="site-header">
        <div className="container">
          <div className="header-inner">
            <a className="brand" href="#top">
              <img src="/favicon.svg" alt="" width={24} height={24} />
              <span>{t(locale, 'app.name')}</span>
            </a>

            <nav className="desktop-nav" aria-label={t(locale, 'nav.primaryLabel')}>
              <ul className="nav-list">
                <li>
                  <a href="#board">{t(locale, 'nav.board')}</a>
                </li>
                <li>
                  <a href="#weather">{t(locale, 'nav.weather')}</a>
                </li>
                <li>
                  <a href="#map">{t(locale, 'nav.map')}</a>
                </li>
                <li>
                  <a href="#follow">{t(locale, 'nav.follow')}</a>
                </li>
                <li>
                  <a href="#support">{t(locale, 'nav.support')}</a>
                </li>
              </ul>
            </nav>

            <div className="controls">
              <button
                id="mobile-menu-toggle"
                type="button"
                className="btn-secondary mobile-menu-btn"
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav"
                onClick={() => setMobileOpen((prev) => !prev)}
              >
                {t(locale, 'nav.menuToggle')}
              </button>
              <button
                id="lang-toggle"
                type="button"
                className="btn-secondary"
                onClick={() => setLocale(locale === 'pl' ? 'en' : 'pl')}
              >
                {t(locale, 'nav.langSwitch')}
              </button>
              <button
                id="theme-toggle"
                type="button"
                className="btn-secondary"
                aria-label={t(locale, 'nav.themeToggle')}
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              >
                {theme === 'dark' ? t(locale, 'nav.themeLight') : t(locale, 'nav.themeDark')}
              </button>
            </div>
          </div>

          <nav
            id="mobile-nav"
            className={`mobile-drawer${mobileOpen ? ' open' : ''}`}
            aria-label={t(locale, 'nav.primaryLabel')}
          >
            <ul className="nav-list">
              <li>
                <a href="#board" onClick={() => setMobileOpen(false)}>
                  {t(locale, 'nav.board')}
                </a>
              </li>
              <li>
                <a href="#weather" onClick={() => setMobileOpen(false)}>
                  {t(locale, 'nav.weather')}
                </a>
              </li>
              <li>
                <a href="#map" onClick={() => setMobileOpen(false)}>
                  {t(locale, 'nav.map')}
                </a>
              </li>
              <li>
                <a href="#follow" onClick={() => setMobileOpen(false)}>
                  {t(locale, 'nav.follow')}
                </a>
              </li>
              <li>
                <a href="#support" onClick={() => setMobileOpen(false)}>
                  {t(locale, 'nav.support')}
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <div className="container workspace">
        <aside className="sidebar" aria-label={t(locale, 'sidebar.title')}>
          <p className="sidebar-title">{t(locale, 'sidebar.title')}</p>
          <div>
            <label
              htmlFor="airport-search"
              className="stat-label"
              style={{ display: 'block', marginBottom: '0.25rem' }}
            >
              {t(locale, 'sidebar.searchLabel')}
            </label>
            <input
              id="airport-search"
              className="sidebar-input"
              type="search"
              value={search}
              placeholder={t(locale, 'sidebar.searchPlaceholder')}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="controls">
            <button
              type="button"
              className={polandOnly ? 'btn' : 'btn-secondary'}
              onClick={() => setPolandOnly(true)}
            >
              {t(locale, 'sidebar.polandOnly')}
            </button>
            <button
              type="button"
              className={!polandOnly ? 'btn' : 'btn-secondary'}
              onClick={() => setPolandOnly(false)}
            >
              {t(locale, 'sidebar.allAirports', { count: AIRPORTS.length })}
            </button>
          </div>
          <ul className="airport-list">
            {visibleAirports.slice(0, 60).map((airport) => {
              const cat = METARS[airport.icao]?.flightCategory;
              return (
                <li key={airport.icao}>
                  <button
                    type="button"
                    className="airport-btn"
                    aria-current={airport.icao === selected?.icao ? 'true' : undefined}
                    onClick={() => setSelectedIcao(airport.icao)}
                  >
                    <span>
                      <span className="iata-code">{airport.iata}</span> {airport.city}
                    </span>
                    {cat && <span className={categoryClass(cat)}>{cat}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <main id="main">
          <section className="hero-board">
            <p className="eyebrow">{t(locale, 'hero.eyebrow')}</p>
            <h1>{t(locale, 'hero.title')}</h1>
            <p className="lead">{t(locale, 'hero.lead')}</p>

            {selected && (
              <div className="flap-row">
                <span className="flap-code">{selected.iata}</span>
                <span className="flap-code">{selected.icao}</span>
                <div>
                  <div className="flap-name">{selected.name}</div>
                  <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                    {selected.city}, {selected.country}
                  </div>
                </div>
              </div>
            )}

            <div className="controls">
              <a
                className="btn-secondary"
                href={RELATED_AIRWISE_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                {t(locale, 'hero.airwiseLink')} ↗
              </a>
            </div>
          </section>

          <section id="board" className="section card" aria-labelledby="board-heading">
            <h2 id="board-heading">
              {t(locale, 'board.title', {
                iata: selected?.iata ?? 'WAW',
                icao: selected?.icao ?? 'EPWA',
              })}
            </h2>
            <div className="controls" style={{ marginBottom: '1rem' }}>
              <button
                type="button"
                className={tab === 'departures' ? 'btn' : 'btn-secondary'}
                onClick={() => setTab('departures')}
              >
                {t(locale, 'board.departures')}
              </button>
              <button
                type="button"
                className={tab === 'arrivals' ? 'btn' : 'btn-secondary'}
                onClick={() => setTab('arrivals')}
              >
                {t(locale, 'board.arrivals')}
              </button>
            </div>

            {!API_BASE || boardQuery.data?.status === 'not_connected' ? (
              <div className="notice-box">
                <h3 style={{ margin: '0 0 0.35rem' }}>{t(locale, 'board.apiNotConnectedTitle')}</h3>
                <p style={{ margin: 0 }}>{t(locale, 'board.apiNotConnectedBody')}</p>
              </div>
            ) : flights.length > 0 ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{t(locale, 'board.colFlight')}</th>
                      <th scope="col">{t(locale, 'board.colDestination')}</th>
                      <th scope="col">{t(locale, 'board.colScheduled')}</th>
                      <th scope="col">{t(locale, 'board.colStatus')}</th>
                      <th scope="col">{t(locale, 'board.colGate')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flights.slice(0, 30).map((flight, index) => (
                      <tr key={`${flight.number ?? index}`}>
                        <td className="iata-code">{flight.number ?? '—'}</td>
                        <td>
                          {flight.movement?.airport?.name ?? flight.movement?.airport?.iata ?? '—'}
                        </td>
                        <td>{flight.movement?.scheduledTime?.local ?? '—'}</td>
                        <td>{flight.status ?? '—'}</td>
                        <td>{flight.movement?.gate ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">{t(locale, 'board.empty')}</p>
            )}
          </section>

          <section id="weather" className="section card" aria-labelledby="weather-heading">
            <h2 id="weather-heading">{t(locale, 'weather.title')}</h2>
            {metar ? (
              <>
                <div className="grid-4">
                  <div className="card">
                    <p className="stat-value">{metar.tempC !== null ? `${metar.tempC}°C` : '—'}</p>
                    <p className="stat-label">{t(locale, 'weather.temp')}</p>
                  </div>
                  <div className="card">
                    <p className="stat-value">
                      {metar.windKt !== null
                        ? `${metar.windDir ?? 'VRB'}° / ${metar.windKt} kt`
                        : '—'}
                    </p>
                    <p className="stat-label">{t(locale, 'weather.wind')}</p>
                  </div>
                  <div className="card">
                    <p className="stat-value">
                      {metar.qnhHpa !== null ? `${metar.qnhHpa} hPa` : '—'}
                    </p>
                    <p className="stat-label">{t(locale, 'weather.qnh')}</p>
                  </div>
                  <div className="card">
                    <p className="stat-value">{metar.flightCategory ?? '—'}</p>
                    <p className="stat-label">{t(locale, 'weather.category')}</p>
                  </div>
                </div>
                {metar.rawOb && (
                  <p className="raw-metar" aria-label={t(locale, 'weather.raw')}>
                    {metar.rawOb}
                  </p>
                )}
              </>
            ) : (
              <p className="muted">{t(locale, 'weather.unavailable')}</p>
            )}

            {selected && (
              <div style={{ marginTop: '1.15rem' }}>
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1rem' }}>
                  {t(locale, 'airport.runways')} · {t(locale, 'airport.elevation')}:{' '}
                  {selected.elevationM !== null ? `${selected.elevationM} m` : '—'} ·{' '}
                  {t(locale, 'airport.coordinates')}: {selected.lat}, {selected.lon}
                </h3>
                {selected.runways.length > 0 ? (
                  <div className="controls">
                    {selected.runways.map((rwy) => (
                      <span key={rwy.ident} className="cat-pill cat-mvfr">
                        RWY {rwy.ident} ({rwy.lengthM ?? '?'} m {rwy.surface ?? ''})
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="muted">{t(locale, 'airport.noRunways')}</p>
                )}
              </div>
            )}
          </section>

          <section id="map" className="section card" aria-labelledby="map-heading">
            <h2 id="map-heading">{t(locale, 'map.title')}</h2>
            <p className="muted">{t(locale, 'map.subtitle')}</p>
            <div className="radar-wrap">
              <svg
                className="radar-svg"
                viewBox="0 0 600 340"
                role="img"
                aria-label={t(locale, 'map.ariaLabel')}
              >
                <rect width="600" height="340" fill="#080a0f" />
                {[85, 170, 255].map((y) => (
                  <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="#1d2636" strokeWidth="1" />
                ))}
                {[150, 300, 450].map((x) => (
                  <line key={x} x1={x} y1="0" x2={x} y2="340" stroke="#1d2636" strokeWidth="1" />
                ))}
                {mapAirports.map((airport) => {
                  const pt = projectEurope(airport.lat, airport.lon);
                  const active = airport.icao === selected?.icao;
                  return (
                    <g key={airport.icao}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={active ? 6 : 3.5}
                        fill={active ? '#f5b82e' : '#64748b'}
                      >
                        <title>
                          {airport.iata} — {airport.name}
                        </title>
                      </circle>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t(locale, 'map.colCodes')}</th>
                    <th scope="col">{t(locale, 'map.colAirport')}</th>
                    <th scope="col">{t(locale, 'map.colCity')}</th>
                    <th scope="col">{t(locale, 'map.colCountry')}</th>
                    <th scope="col">{t(locale, 'map.colMetar')}</th>
                  </tr>
                </thead>
                <tbody>
                  {AIRPORTS.filter((a) => a.country === 'PL').map((airport) => {
                    const cat = METARS[airport.icao]?.flightCategory;
                    return (
                      <tr key={airport.icao}>
                        <td className="iata-code">
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => setSelectedIcao(airport.icao)}
                          >
                            {airport.iata} / {airport.icao}
                          </button>
                        </td>
                        <td>{airport.name}</td>
                        <td>{airport.city}</td>
                        <td>{airport.country}</td>
                        <td>{cat ? <span className={categoryClass(cat)}>{cat}</span> : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section id="follow" className="section card" aria-labelledby="follow-heading">
            <h2 id="follow-heading">{t(locale, 'follow.title')}</h2>
            <form onSubmit={pinFlight} className="controls" style={{ marginBottom: '0.75rem' }}>
              <label htmlFor="flight-callsign" className="stat-label" style={{ width: '100%' }}>
                {t(locale, 'follow.label')}
              </label>
              <input
                id="flight-callsign"
                className="sidebar-input"
                style={{ maxWidth: '18rem' }}
                type="text"
                value={flightInput}
                placeholder={t(locale, 'follow.placeholder')}
                onChange={(event) => setFlightInput(event.target.value)}
              />
              <button type="submit" className="btn">
                {t(locale, 'follow.button')}
              </button>
            </form>
            {pinnedFlight && (
              <div className="controls" aria-live="polite">
                <span className="cat-pill cat-vfr">
                  {t(locale, 'follow.pinned', { callsign: pinnedFlight })}
                </span>
                <button type="button" className="btn-secondary" onClick={unpinFlight}>
                  {t(locale, 'follow.unpin')}
                </button>
              </div>
            )}
            <p className="muted" style={{ marginBottom: 0 }}>
              {t(locale, 'follow.note')}
            </p>
          </section>

          <section className="section notice-box">
            <p style={{ margin: '0 0 0.35rem' }}>
              {t(locale, 'source.attribution')} ·{' '}
              {t(locale, 'source.updated', { date: weatherSnapshot.updatedAt.slice(0, 10) })}
            </p>
            <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
              {t(locale, 'source.openskyNotice')}
            </p>
          </section>

          <section id="support" className="section card" aria-labelledby="support-heading">
            <h2 id="support-heading">{t(locale, 'support.title')}</h2>
            <p className="muted">{t(locale, 'support.body')}</p>
            <div className="controls">
              <a
                className="btn"
                href={GITHUB_SPONSORS_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                {t(locale, 'support.githubSponsors')}
              </a>
              {PATRONITE_URL && (
                <a
                  className="btn-secondary"
                  href={PATRONITE_URL}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t(locale, 'support.patronite')}
                </a>
              )}
            </div>
          </section>
        </main>
      </div>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <p style={{ margin: '0 0 0.35rem' }}>{t(locale, 'footer.license')}</p>
            <p style={{ margin: 0 }}>
              {t(locale, 'footer.related')}{' '}
              <a href={RELATED_AIRWISE_URL} rel="noopener noreferrer" target="_blank">
                Airwise
              </a>
            </p>
          </div>
          <ul className="footer-links">
            <li>
              <a href={GITHUB_SPONSORS_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'footer.sponsors')}
              </a>
            </li>
            {PATRONITE_URL && (
              <li>
                <a href={PATRONITE_URL} rel="noopener noreferrer" target="_blank">
                  {t(locale, 'support.patronite')}
                </a>
              </li>
            )}
            <li>
              <a href={GITHUB_REPO_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'footer.sourceCode')}
              </a>
            </li>
            <li>
              <a className="btn-secondary" href="#top">
                ↑ {t(locale, 'footer.backToTop')}
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
