/*
 * Home page: photographic hero with the airport search and live METAR widgets, the Polish
 * airports as tiles with their latest METAR, the flight categories across the airports beside
 * the airports with difficult conditions, a map preview, the 24 hour Polish trend, how the data
 * gets here with the state of its sources, audience and FAQ, and a closing call to action.
 * Every number comes from the latest snapshot.
 */
import { Accordion } from '@base-ui/react/accordion';
import { AirportMap } from '../components/AirportMap';
import { AirportSearch } from '../components/AirportSearch';
import { AirportTiles } from '../components/AirportTiles';
import { CategoryHelp } from '../components/CategoryHelp';
import { FlapBoard } from '../components/FlapBoard';
import { Icon } from '../components/Icons';
import { LazyOnView } from '../components/LazyOnView';
import { Photo } from '../components/Photo';
import { Pill } from '../components/Pill';
import { SourceNote } from '../components/SourceNote';
import { Sparkline } from '../components/Sparkline';
import { StatTile } from '../components/StatTile';
import { TrendTabs } from '../components/TrendTabs';
import { useReveal } from '../hooks/motion';
import { formatStamp, isStale, SUMMARY, useAirports, useWeather } from '../lib/data';
import { formatNumber, formatTemp, formatWind } from '../lib/format';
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
          <h1 id="hero-title">{t(locale, 'hero.title')}</h1>
          <p className="hero-lead">{t(locale, 'hero.lead', { count: SUMMARY.observed })}</p>
          <AirportSearch id="hero-q" label={t(locale, 'hero.searchLabel')} />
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
        <div className="tiles-slot">
          {items.length ? (
            <AirportTiles label={t(locale, 'home.polandTitle')} items={items} />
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
  const metars = useWeather().data?.metars ?? {};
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
        <div className="split">
          <Reveal>
            <h3 className="split-title">
              {t(locale, 'home.categories')}
              <CategoryHelp />
            </h3>
            <div className="cat-bar" aria-hidden="true">
              {CATEGORIES.map((c) => (
                <span
                  key={c}
                  className={`cat-seg cat-seg-${c.toLowerCase()}`}
                  style={{ flexGrow: SUMMARY.categories[c] }}
                />
              ))}
            </div>
            <ul className="rows">
              {CATEGORIES.map((c) => (
                <li key={c}>
                  <Link
                    className="row row-category"
                    href={`${buildPath(locale, 'weather')}?cat=${c}#table`}
                  >
                    <Pill category={c} />
                    <span className="row-main">
                      {t(locale, `cat.${c.toLowerCase()}` as MessageKey)}
                    </span>
                    <span className="row-number">{SUMMARY.categories[c]}</span>
                    <span className="row-share">
                      {Math.round((SUMMARY.categories[c] / total) * 100)}%
                    </span>
                    <Icon name="arrow-right" size={16} />
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal>
            <h3 className="split-title">{t(locale, 'home.watch')}</h3>
            <p className="muted">{t(locale, 'home.watchNote')}</p>
            {watch.length === 0 ? (
              <p className="muted">
                {airports.isLoading ? t(locale, 'common.loading') : t(locale, 'home.watchNone')}
              </p>
            ) : (
              <ul className="rows">
                {watch.map((a) => (
                  <li key={a.icao}>
                    <Link className="row row-airport" href={buildPath(locale, 'airport', a.icao)}>
                      <span className="search-code">{a.iata}</span>
                      <span className="row-main">{airportCity(a, locale)}</span>
                      <span className="row-share">
                        {formatTemp(metars[a.icao])}, {formatWind(metars[a.icao], locale)}
                      </span>
                      <Pill category={metars[a.icao]?.flightCategory} />
                    </Link>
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
    <section id="trend" className="section trend" aria-labelledby="trend-title">
      <div className="container">
        <Reveal>
          <h2 id="trend-title">{t(locale, 'home.trendTitle')}</h2>
          <p className="muted section-lead">{t(locale, 'home.trendLead')}</p>
        </Reveal>
        <TrendTabs />
      </div>
    </section>
  );
}

function MapSection() {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  return (
    <section id="map" className="section" aria-labelledby="map-title">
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

function Data() {
  const locale = useLocale();
  const state = isStale(SUMMARY.updatedAt)
    ? t(locale, 'source.stale')
    : t(locale, 'status.connected');
  const rows: Array<{ name: string; note: MessageKey }> = [
    { name: 'OurAirports', note: 'status.ourairports' },
    { name: 'aviationweather.gov', note: 'status.metar' },
    { name: 'OpenSky Network', note: 'status.opensky' },
    { name: 'Wikidata', note: 'status.wikidata' },
  ];
  return (
    <section className="section band">
      <div className="container split">
        <section id="how" className="anchor" aria-labelledby="how-title">
          <h2 id="how-title">{t(locale, 'how.title')}</h2>
          <ol className="steps">
            {STEPS.map(([title, text]) => (
              <li key={title}>
                <h3>{t(locale, title)}</h3>
                <p className="muted">{t(locale, text)}</p>
              </li>
            ))}
          </ol>
        </section>
        <section id="status" className="anchor" aria-labelledby="status-title">
          <h2 id="status-title">{t(locale, 'status.title')}</h2>
          <p className="muted">{t(locale, 'status.lead')}</p>
          <ul className="rows">
            {rows.map((row) => (
              <li key={row.name} className="row row-source">
                <span className="row-main">
                  <strong>{row.name}</strong>
                  <small>{t(locale, row.note)}</small>
                </span>
                <span className="status-state">{state}</span>
              </li>
            ))}
          </ul>
          <SourceNote source={SUMMARY.source} updatedAt={SUMMARY.updatedAt} />
        </section>
      </div>
    </section>
  );
}

function Questions() {
  const locale = useLocale();
  return (
    <section className="section">
      <div className="container split split-wide-right">
        <section id="who" className="anchor" aria-labelledby="who-title">
          <h2 id="who-title">{t(locale, 'who.title')}</h2>
          <dl className="audience">
            {AUDIENCE.map(([title, text]) => (
              <div key={title}>
                <dt>{t(locale, title)}</dt>
                <dd className="muted">{t(locale, text)}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section id="faq" className="anchor" aria-labelledby="faq-title">
          <h2 id="faq-title">{t(locale, 'faq.title')}</h2>
          <Accordion.Root className="faq" hiddenUntilFound defaultValue={[FAQ[0][0]]}>
            {FAQ.map(([q, a]) => (
              <Accordion.Item key={q} value={q} className="faq-item">
                <Accordion.Header className="faq-header">
                  <Accordion.Trigger className="faq-trigger">
                    {t(locale, q)}
                    <Icon name="chevron-down" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel className="faq-panel">
                  <p>{t(locale, a)}</p>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </section>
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
      <MapSection />
      <Trend />
      <Data />
      <Questions />
      <Closing />
    </>
  );
}
