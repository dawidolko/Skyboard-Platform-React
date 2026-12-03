/*
 * Home page: photographic hero with the airport search and live METAR widgets, a carousel of
 * the Polish airports with their latest METAR, conditions across
 * the airports, a 24 hour Polish trend, a map preview, how it works, source status, audience,
 * FAQ and a closing call to action. Every number comes from the latest snapshot.
 */
import { useState, type FormEvent } from 'react';
import { AirportMap } from '../components/AirportMap';
import { AirportStrip } from '../components/AirportStrip';
import { FlapBoard } from '../components/FlapBoard';
import { Icon } from '../components/Icons';
import { LazyOnView } from '../components/LazyOnView';
import { Photo } from '../components/Photo';
import { Pill } from '../components/Pill';
import { SourceNote } from '../components/SourceNote';
import { Sparkline } from '../components/Sparkline';
import { StatTile } from '../components/StatTile';
import { TrendChart } from '../components/TrendChart';
import { useReveal } from '../hooks/motion';
import { formatStamp, isStale, SUMMARY, useAirports, useWeather } from '../lib/data';
import { formatNumber } from '../lib/format';
import { intlLocale, t, type MessageKey } from '../lib/i18n';
import { airportCity, placeLabel } from '../lib/names';
import { Link, navigate, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';
import { GITHUB_SPONSORS_URL, PATRONITE_URL } from '../lib/support';
import { CATEGORIES } from '../lib/types';

const FAQ: Array<[MessageKey, MessageKey]> = [
  ['faq.q1', 'faq.a1'],
  ['faq.q2', 'faq.a2'],
  ['faq.q3', 'faq.a3'],
  ['faq.q4', 'faq.a4'],
];

const STEPS: Array<[MessageKey, MessageKey]> = [
  ['how.step1', 'how.step1Text'],
  ['how.step2', 'how.step2Text'],
  ['how.step3', 'how.step3Text'],
];

const AUDIENCE: Array<[MessageKey, MessageKey]> = [
  ['who.travellers', 'who.travellersText'],
  ['who.pilots', 'who.pilotsText'],
  ['who.developers', 'who.developersText'],
];

function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

function Hero() {
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    navigate(`${buildPath(locale, 'airports')}${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  };
  const temps = SUMMARY.polishTempTrend.map((p) => p.value);
  const latest = temps[temps.length - 1];
  const restricted = SUMMARY.categories.IFR + SUMMARY.categories.LIFR;
  const stamp = formatStamp(SUMMARY.updatedAt, intlLocale(locale));
  const windiest = SUMMARY.windiest;

  return (
    <section className="hero on-dark" aria-labelledby="hero-title">
      <div className="hero-media" aria-hidden="true">
        <Photo name="hero-wing" priority sizes="100vw" />
      </div>
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">{t(locale, 'hero.eyebrow')}</p>
          <h1 id="hero-title">{t(locale, 'hero.title')}</h1>
          <p className="hero-lead">{t(locale, 'hero.lead', { count: SUMMARY.observed })}</p>
          <form className="hero-search" role="search" onSubmit={submit}>
            <label htmlFor="hero-q">{t(locale, 'hero.searchLabel')}</label>
            <div className="hero-search-row">
              <input
                id="hero-q"
                type="search"
                value={query}
                placeholder={t(locale, 'hero.searchPlaceholder')}
                autoComplete="off"
                onChange={(event) => setQuery(event.target.value)}
              />
              <button type="submit" className="btn">
                <Icon name="search" />
                {t(locale, 'hero.searchButton')}
              </button>
            </div>
          </form>
          <ul className="hero-chips" aria-label={t(locale, 'hero.quick')}>
            {SUMMARY.featured.map((row) => (
              <li key={row.icao}>
                <Link href={buildPath(locale, 'airport', row.icao)} className="chip">
                  {row.iata}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <FlapBoard />
      </div>

      <div className="container hero-stats">
        <StatTile
          label={t(locale, 'stat.observed')}
          value={SUMMARY.observed}
          unit={` / ${SUMMARY.airports}`}
          caption={t(locale, 'stat.observedCaption', { date: stamp })}
        />
        <StatTile
          label={t(locale, 'stat.restricted')}
          value={restricted}
          caption={t(locale, 'stat.restrictedCaption')}
        />
        <StatTile
          label={t(locale, 'stat.meanTemp')}
          value={latest !== undefined ? formatNumber(latest, locale) : '—'}
          unit="°C"
          caption={t(locale, 'stat.meanTempCaption')}
        >
          <Sparkline
            values={temps}
            label={t(locale, 'stat.sparkLabel', {
              min: formatNumber(Math.min(...temps), locale),
              max: formatNumber(Math.max(...temps), locale),
            })}
          />
        </StatTile>
        <StatTile
          label={t(locale, 'stat.windiest')}
          value={windiest?.windKt ?? '—'}
          unit=" kt"
          caption={windiest ? placeLabel(windiest, locale) : t(locale, 'stat.none')}
        />
      </div>
    </section>
  );
}

function PolandNow() {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  const items = (airports.data?.airports ?? [])
    .filter((a) => a.country === 'PL' && weather.data?.metars[a.icao])
    .sort((a, b) => airportCity(a, locale).localeCompare(airportCity(b, locale), locale))
    .map((airport) => ({ airport, metar: weather.data?.metars[airport.icao] }));

  return (
    <section id="poland" className="section" aria-labelledby="poland-title">
      <div className="container">
        <Reveal>
          <h2 id="poland-title">{t(locale, 'home.polandTitle')}</h2>
          <p className="muted section-lead">{t(locale, 'home.polandLead')}</p>
        </Reveal>
        <div className="strip-slot">
          {items.length ? (
            <AirportStrip id="home-poland" label={t(locale, 'home.polandTitle')} items={items} />
          ) : (
            <p className="muted" role="status">
              {t(locale, 'common.loading')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function Conditions() {
  const locale = useLocale();
  const airports = useAirports();
  const total = CATEGORIES.reduce((sum, key) => sum + SUMMARY.categories[key], 0) || 1;
  const byIcao = new Map((airports.data?.airports ?? []).map((a) => [a.icao, a]));
  const watch = SUMMARY.restricted
    .map((icao) => byIcao.get(icao))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .sort((a, b) => Number(b.country === 'PL') - Number(a.country === 'PL'))
    .slice(0, 6);

  return (
    <section id="conditions" className="section band" aria-labelledby="conditions-title">
      <div className="container">
        <Reveal>
          <h2 id="conditions-title">{t(locale, 'home.conditionsTitle', { count: total })}</h2>
          <p className="muted section-lead">{t(locale, 'home.conditionsLead')}</p>
        </Reveal>
        <div className="two-col">
          <Reveal className="card">
            <h3>{t(locale, 'home.categories')}</h3>
            <div
              className="cat-bar"
              role="img"
              aria-label={CATEGORIES.map((c) => `${c} ${SUMMARY.categories[c]}`).join(', ')}
            >
              {CATEGORIES.map((c) => (
                <span
                  key={c}
                  className={`cat-seg cat-seg-${c.toLowerCase()}`}
                  style={{ flexGrow: SUMMARY.categories[c] }}
                />
              ))}
            </div>
            <ul className="cat-legend">
              {CATEGORIES.map((c) => (
                <li key={c}>
                  <Pill category={c} />
                  <span>
                    {SUMMARY.categories[c]} · {Math.round((SUMMARY.categories[c] / total) * 100)}%
                  </span>
                  <span className="muted">{t(locale, `cat.${c.toLowerCase()}` as MessageKey)}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal className="card">
            <h3>{t(locale, 'home.watch')}</h3>
            <p className="muted">{t(locale, 'home.watchNote')}</p>
            {watch.length === 0 ? (
              <p className="muted">
                {airports.isLoading ? t(locale, 'common.loading') : t(locale, 'home.watchNone')}
              </p>
            ) : (
              <ul className="watch-list">
                {watch.map((a) => (
                  <li key={a.icao}>
                    <Link href={buildPath(locale, 'airport', a.icao)}>
                      <span className="code">{a.iata}</span> {airportCity(a, locale)}
                    </Link>
                    <span className="muted">{a.country}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link className="text-link" href={`${buildPath(locale, 'weather')}#restricted`}>
              {t(locale, 'home.watchAll')} <Icon name="arrow-right" size={16} />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Trend() {
  const locale = useLocale();
  return (
    <section id="trend" className="section" aria-labelledby="trend-title">
      <div className="container">
        <Reveal>
          <h2 id="trend-title">{t(locale, 'home.trendTitle')}</h2>
          <p className="muted section-lead">{t(locale, 'home.trendLead')}</p>
        </Reveal>
        <div className="two-col">
          <Reveal className="card">
            <TrendChart
              series={SUMMARY.polishTempTrend}
              unit="°C"
              title={t(locale, 'home.trendTemp')}
              valueLabel={t(locale, 'weather.temp')}
            />
          </Reveal>
          <Reveal className="card">
            <TrendChart
              series={SUMMARY.polishWindTrend}
              unit="kt"
              title={t(locale, 'home.trendWind')}
              valueLabel={t(locale, 'weather.wind')}
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function MapSection() {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  return (
    <section id="map" className="section band" aria-labelledby="map-title">
      <div className="container">
        <Reveal>
          <h2 id="map-title">{t(locale, 'home.mapTitle')}</h2>
          <p className="muted section-lead">{t(locale, 'home.mapLead')}</p>
        </Reveal>
        <LazyOnView minHeight={420}>
          {airports.data && weather.data ? (
            <AirportMap
              airports={airports.data.airports}
              metars={weather.data.metars}
              onPick={(icao) => navigate(buildPath(locale, 'airport', icao))}
            />
          ) : (
            <div className="map-frame map-loading" aria-busy="true" />
          )}
        </LazyOnView>
        <p className="text-center map-more">
          <Link className="btn btn-ghost" href={buildPath(locale, 'map')}>
            {t(locale, 'home.mapOpen')}
          </Link>
        </p>
      </div>
    </section>
  );
}

function How() {
  const locale = useLocale();
  return (
    <section id="how" className="section" aria-labelledby="how-title">
      <div className="container">
        <Reveal>
          <h2 id="how-title">{t(locale, 'how.title')}</h2>
        </Reveal>
        <ol className="steps">
          {STEPS.map(([title, text], index) => (
            <li key={title}>
              <Reveal className="card step">
                <span className="step-num" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{t(locale, title)}</h3>
                <p className="muted">{t(locale, text)}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Status() {
  const locale = useLocale();
  const stale = isStale(SUMMARY.updatedAt);
  const rows: Array<{ name: string; note: MessageKey }> = [
    { name: 'OurAirports', note: 'status.ourairports' },
    { name: 'aviationweather.gov', note: 'status.metar' },
    { name: 'OpenSky Network', note: 'status.opensky' },
    { name: 'Wikidata', note: 'status.wikidata' },
  ];
  return (
    <section id="status" className="section band" aria-labelledby="status-title">
      <div className="container">
        <Reveal>
          <h2 id="status-title">{t(locale, 'status.title')}</h2>
          <p className="muted section-lead">{t(locale, 'status.lead')}</p>
        </Reveal>
        <ul className="status-grid">
          {rows.map((row) => (
            <li key={row.name}>
              <Reveal className="card status-card">
                <p className="status-name">{row.name}</p>
                <p className="status-state status-live">
                  {stale ? t(locale, 'source.stale') : t(locale, 'status.connected')}
                </p>
                <p className="muted">{t(locale, row.note)}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <SourceNote source={SUMMARY.source} updatedAt={SUMMARY.updatedAt} />
      </div>
    </section>
  );
}

function Audience() {
  const locale = useLocale();
  return (
    <section id="who" className="section" aria-labelledby="who-title">
      <div className="container">
        <Reveal>
          <h2 id="who-title">{t(locale, 'who.title')}</h2>
        </Reveal>
        <ul className="audience">
          {AUDIENCE.map(([title, text]) => (
            <li key={title}>
              <Reveal className="card">
                <h3>{t(locale, title)}</h3>
                <p className="muted">{t(locale, text)}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Faq() {
  const locale = useLocale();
  return (
    <section id="faq" className="section band" aria-labelledby="faq-title">
      <div className="container narrow">
        <Reveal>
          <h2 id="faq-title">{t(locale, 'faq.title')}</h2>
        </Reveal>
        {FAQ.map(([q, a]) => (
          <details key={q} className="faq-item">
            <summary>{t(locale, q)}</summary>
            <p>{t(locale, a)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Closing() {
  const locale = useLocale();
  return (
    <section className="closing on-dark" aria-labelledby="closing-title">
      <div className="closing-media" aria-hidden="true">
        <Photo name="closing-wing" sizes="100vw" />
      </div>
      <div className="container closing-inner">
        <h2 id="closing-title">{t(locale, 'closing.title')}</h2>
        <p>{t(locale, 'closing.text')}</p>
        <div className="closing-actions">
          <Link className="btn" href={buildPath(locale, 'airports')}>
            {t(locale, 'closing.primary')}
          </Link>
          <a
            className="btn btn-light"
            href={GITHUB_SPONSORS_URL}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Icon name="heart" />
            {t(locale, 'support.githubSponsors')}
          </a>
          {PATRONITE_URL ? (
            <a
              className="btn btn-light"
              href={PATRONITE_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              {t(locale, 'support.patronite')}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <>
      <Hero />
      <PolandNow />
      <Conditions />
      <Trend />
      <MapSection />
      <How />
      <Status />
      <Audience />
      <Faq />
      <Closing />
    </>
  );
}
