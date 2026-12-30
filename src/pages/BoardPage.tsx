/*
 * Board page: a split-flap board of every Polish airport with its latest METAR, the conditions
 * and the TAF forecast of a chosen airport, the aircraft over Poland from the last OpenSky
 * snapshot (anonymous access, no key) and a flight pin kept only in the browser that finds the
 * pinned callsign in that snapshot.
 */
import { useMemo, useState, type FormEvent } from 'react';
import { CategoryHelp } from '../components/CategoryHelp';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { paginate, Pagination, readPaging } from '../components/Pagination';
import { Pill } from '../components/Pill';
import { SourceNote } from '../components/SourceNote';
import { StatTile } from '../components/StatTile';
import { TafForecast } from '../components/TafForecast';
import { SelectField } from '../components/ui/SelectField';
import { WindArrow } from '../components/WindArrow';
import { SUMMARY, useAircraft, useAirports, useWeather } from '../lib/data';
import { countryName, formatNumber, formatTemp, formatWind } from '../lib/format';
import { t } from '../lib/i18n';
import { airportCity, airportName, placeLabel } from '../lib/names';
import { Link, useLocale, useSearchParams } from '../lib/router';
import { buildPath } from '../lib/routes';
import type { Aircraft } from '../lib/types';

const SECTIONS: SectionDef[] = [
  { id: 'board', label: 'board.section' },
  { id: 'conditions', label: 'board.conditions' },
  { id: 'forecast', label: 'board.forecast' },
  { id: 'aircraft', label: 'board.aircraft' },
  { id: 'follow', label: 'board.follow' },
];

const PIN_KEY = 'skyboard-pinned';

function readPin(): string {
  try {
    return window.localStorage.getItem(PIN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function BoardPage() {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  const aircraft = useAircraft();
  const [params, setParams] = useSearchParams();
  const icao = params.get('airport') ?? 'EPWA';
  const { page, pageSize } = readPaging(params);
  const polish = useMemo(
    () =>
      (airports.data?.airports ?? [])
        .filter((a) => a.country === 'PL')
        .sort((a, b) => airportCity(a, locale).localeCompare(airportCity(b, locale), locale)),
    [airports.data, locale],
  );
  const airport = polish.find((a) => a.icao === icao) ?? polish[0];
  const metar = airport ? weather.data?.metars[airport.icao] : undefined;
  const flying = (aircraft.data?.aircraft ?? []).filter((a) => !a.onGround);
  const [pinned, setPinned] = useState(readPin);
  const [input, setInput] = useState('');
  const meanTemp = SUMMARY.polishTempTrend.at(-1)?.value;
  const found: Aircraft | undefined = pinned
    ? aircraft.data?.aircraft.find((a) => a.callsign === pinned)
    : undefined;

  const pin = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = input
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    if (!cleaned) return;
    setPinned(cleaned);
    setInput('');
    try {
      window.localStorage.setItem(PIN_KEY, cleaned);
    } catch {
      return;
    }
  };
  const unpin = () => {
    setPinned('');
    try {
      window.localStorage.removeItem(PIN_KEY);
    } catch {
      return;
    }
  };

  const altitude = (a: Aircraft) =>
    a.altM !== null ? `${formatNumber(Math.round(a.altM / 10) * 10, locale, 0)} m` : '—';
  const speed = (a: Aircraft) =>
    a.speedMs !== null ? `${formatNumber(Math.round(a.speedMs * 3.6), locale, 0)} km/h` : '—';
  const country = (a: Aircraft) =>
    a.countryCode ? countryName(a.countryCode, locale) : (a.country ?? '—');

  return (
    <PageLayout
      title={t(locale, 'board.title')}
      lead={t(locale, 'board.lead')}
      sections={SECTIONS}
      next={['airports', 'weather', 'map']}
      photo="head-board"
      figures={[
        {
          label: t(locale, 'board.figurePolish'),
          value: formatNumber(SUMMARY.polishObserved, locale, 0),
        },
        {
          label: t(locale, 'board.figureAircraft'),
          value: aircraft.data ? formatNumber(flying.length, locale, 0) : '—',
        },
        {
          label: t(locale, 'stat.meanTemp'),
          value: meanTemp === undefined ? '—' : `${formatNumber(meanTemp, locale)}°C`,
        },
        {
          label: t(locale, 'board.figureWindiest', { city: placeLabel(SUMMARY.windiest, locale) }),
          value: SUMMARY.windiest?.windKt != null ? `${SUMMARY.windiest.windKt} kt` : '—',
        },
      ]}
      stamp={
        weather.data ? (
          <SourceNote source={weather.data.source} updatedAt={weather.data.updatedAt} />
        ) : null
      }
    >
      <Section id="board" title={t(locale, 'board.section')} lead={t(locale, 'board.sectionLead')}>
        <div className="on-dark flap-board big-board">
          {polish.length ? (
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label={t(locale, 'board.section')}
            >
              <table className="flap-table">
                <caption className="sr-only">{t(locale, 'board.section')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t(locale, 'hero.colAirport')}</th>
                    <th scope="col">{t(locale, 'weather.temp')}</th>
                    <th scope="col">{t(locale, 'weather.wind')}</th>
                    <th scope="col">
                      <span className="th-tools">
                        {t(locale, 'weather.category')}
                        <CategoryHelp />
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {polish.map((row, index) => {
                    const m = weather.data?.metars[row.icao];
                    return (
                      <tr key={row.icao}>
                        <th scope="row">
                          <Link href={buildPath(locale, 'airport', row.icao)} className="flap-link">
                            <span className="flap" style={{ ['--i' as string]: index }}>
                              {row.iata}
                            </span>
                            <span className="flap-city">{airportCity(row, locale)}</span>
                          </Link>
                        </th>
                        <td>{formatTemp(m)}</td>
                        <td>
                          <span className="wind">
                            <WindArrow from={m?.windDir} />
                            {formatWind(m, locale)}
                          </span>
                        </td>
                        <td>
                          <Pill category={m?.flightCategory} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p role="status">{t(locale, 'common.loading')}</p>
          )}
        </div>
      </Section>

      <Section id="conditions" title={t(locale, 'board.conditions')}>
        {airport ? (
          <SelectField
            id="board-airport"
            className="field field-solo"
            label={t(locale, 'board.airportLabel')}
            value={airport.icao}
            options={polish.map((a) => ({
              value: a.icao,
              label: airportName(a, locale),
              note: a.iata,
            }))}
            onChange={(next) => setParams({ airport: next })}
          />
        ) : null}
        {metar && airport ? (
          <>
            <div className="tile-grid">
              <StatTile label={t(locale, 'weather.temp')} value={formatTemp(metar)} />
              <StatTile label={t(locale, 'weather.wind')} value={formatWind(metar, locale)} />
              <div className="stat-tile">
                <p className="stat-label stat-label-help">
                  {t(locale, 'weather.category')}
                  <CategoryHelp />
                </p>
                <p className="stat-value">
                  <Pill category={metar.flightCategory} />
                </p>
              </div>
            </div>
            <p>
              <Link className="text-link" href={buildPath(locale, 'airport', airport.icao)}>
                {t(locale, 'board.openAirport', { iata: airport.iata })}
              </Link>
            </p>
          </>
        ) : (
          <p className="muted">{t(locale, 'weather.unavailable')}</p>
        )}
      </Section>

      <Section
        id="forecast"
        title={t(locale, 'board.forecast')}
        lead={t(locale, 'airport.forecastLead')}
      >
        {airport ? <TafForecast icao={airport.icao} /> : null}
      </Section>

      <Section
        id="aircraft"
        title={t(locale, 'board.aircraft')}
        lead={t(locale, 'board.aircraftLead')}
      >
        {aircraft.data ? (
          <>
            <SourceNote source={aircraft.data.source} updatedAt={aircraft.data.updatedAt} />
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label={t(locale, 'board.aircraft')}
            >
              <table className="table-stack">
                <caption className="sr-only">{t(locale, 'board.aircraft')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t(locale, 'board.colCallsign')}</th>
                    <th scope="col">{t(locale, 'board.colCountry')}</th>
                    <th scope="col">{t(locale, 'board.colAltitude')}</th>
                    <th scope="col">{t(locale, 'board.colSpeed')}</th>
                    <th scope="col">{t(locale, 'board.colHeading')}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginate(flying, page, pageSize).map((a) => (
                    <tr
                      key={a.icao24}
                      className={a.callsign === pinned ? 'is-selected' : undefined}
                    >
                      <th scope="row" className="code">
                        {a.callsign ?? a.icao24.toUpperCase()}
                      </th>
                      <td data-label={t(locale, 'board.colCountry')}>{country(a)}</td>
                      <td data-label={t(locale, 'board.colAltitude')}>{altitude(a)}</td>
                      <td data-label={t(locale, 'board.colSpeed')}>{speed(a)}</td>
                      <td data-label={t(locale, 'board.colHeading')}>
                        {a.heading !== null ? `${Math.round(a.heading)}°` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              id="aircraft"
              total={flying.length}
              page={page}
              pageSize={pageSize}
              onPage={(next) => setParams({ page: String(next) })}
              onSize={(size) => setParams({ size: String(size), page: null })}
            />
            <p className="muted">{t(locale, 'board.aircraftNote')}</p>
          </>
        ) : (
          <p role="status">{t(locale, 'common.loading')}</p>
        )}
      </Section>

      <Section id="follow" title={t(locale, 'board.follow')} lead={t(locale, 'board.followLead')}>
        <form className="filters" onSubmit={pin}>
          <div className="field">
            <label htmlFor="flight-callsign">{t(locale, 'follow.label')}</label>
            <input
              id="flight-callsign"
              type="text"
              value={input}
              maxLength={12}
              autoComplete="off"
              placeholder={t(locale, 'follow.placeholder')}
              onChange={(event) => setInput(event.target.value)}
            />
          </div>
          <button type="submit" className="btn">
            {t(locale, 'follow.button')}
          </button>
        </form>
        {pinned ? (
          <div className="pinned" role="status">
            <p>
              <span className="pill pill-vfr">
                {t(locale, 'follow.pinned', { callsign: pinned })}
              </span>{' '}
              <button type="button" className="btn btn-ghost btn-small" onClick={unpin}>
                {t(locale, 'follow.unpin')}
              </button>
            </p>
            <p>
              {found
                ? t(locale, 'follow.found', {
                    callsign: pinned,
                    country: country(found),
                    altitude: altitude(found),
                    speed: speed(found),
                    lat: formatNumber(found.lat, locale, 2),
                    lon: formatNumber(found.lon, locale, 2),
                  })
                : t(locale, 'follow.notFound', { callsign: pinned })}
            </p>
          </div>
        ) : null}
        <p className="muted">{t(locale, 'follow.note')}</p>
      </Section>
    </PageLayout>
  );
}
