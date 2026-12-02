/*
 * Board page: departures and arrivals for a chosen Polish airport (Worker required, with a clear
 * "not connected yet" state), the airport's latest METAR, a flight pin kept only in the browser,
 * and the notes on the live sources.
 */
import { useState, type FormEvent } from 'react';
import { FlightBoard } from '../components/FlightBoard';
import { NotConnected } from '../components/NotConnected';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { Pill } from '../components/Pill';
import { SourceNote } from '../components/SourceNote';
import { StatTile } from '../components/StatTile';
import { API_URL } from '../lib/config';
import { useAirports, useWeather } from '../lib/data';
import { formatTemp, formatWind } from '../lib/format';
import { t } from '../lib/i18n';
import { Link, useLocale, useSearchParams } from '../lib/router';
import { buildPath } from '../lib/routes';

const SECTIONS: SectionDef[] = [
  { id: 'board', label: 'board.section' },
  { id: 'conditions', label: 'board.conditions' },
  { id: 'follow', label: 'board.follow' },
  { id: 'live', label: 'board.live' },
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
  const [params, setParams] = useSearchParams();
  const icao = params.get('airport') ?? 'EPWA';
  const polish = (airports.data?.airports ?? []).filter((a) => a.country === 'PL');
  const airport = polish.find((a) => a.icao === icao) ?? polish[0];
  const metar = airport ? weather.data?.metars[airport.icao] : undefined;
  const [pinned, setPinned] = useState(readPin);
  const [input, setInput] = useState('');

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

  return (
    <PageLayout
      title={t(locale, 'board.title')}
      lead={t(locale, 'board.lead')}
      sections={SECTIONS}
      next={['airports', 'weather', 'map']}
      stamp={
        weather.data ? (
          <SourceNote source={weather.data.source} updatedAt={weather.data.updatedAt} />
        ) : null
      }
    >
      <Section id="board" title={t(locale, 'board.section')}>
        <div className="field field-inline">
          <label htmlFor="board-airport">{t(locale, 'board.airportLabel')}</label>
          <select
            id="board-airport"
            value={airport?.icao ?? ''}
            onChange={(event) => setParams({ airport: event.target.value })}
          >
            {polish.map((a) => (
              <option key={a.icao} value={a.icao}>
                {a.iata} — {a.name}
              </option>
            ))}
          </select>
        </div>
        {airport ? <FlightBoard icao={airport.icao} /> : null}
      </Section>

      <Section id="conditions" title={t(locale, 'board.conditions')}>
        {metar && airport ? (
          <>
            <div className="tile-grid">
              <StatTile label={t(locale, 'weather.temp')} value={formatTemp(metar)} />
              <StatTile label={t(locale, 'weather.wind')} value={formatWind(metar)} />
              <div className="stat-tile">
                <p className="stat-label">{t(locale, 'weather.category')}</p>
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
          <p className="pinned" role="status">
            <span className="pill pill-vfr">
              {t(locale, 'follow.pinned', { callsign: pinned })}
            </span>
            <button type="button" className="btn btn-ghost btn-small" onClick={unpin}>
              {t(locale, 'follow.unpin')}
            </button>
          </p>
        ) : null}
        <p className="muted">{t(locale, 'follow.note')}</p>
      </Section>

      <Section id="live" title={t(locale, 'board.live')}>
        {API_URL ? (
          <p className="muted">{t(locale, 'board.liveConnected')}</p>
        ) : (
          <NotConnected titleKey="board.notConnectedTitle" bodyKey="board.notConnectedBody" />
        )}
      </Section>
    </PageLayout>
  );
}
