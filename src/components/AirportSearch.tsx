/*
 * Airport search with suggestions (Base UI autocomplete), used in the hero and in the header
 * dialog: type a code, a city or a name, with or without accents, and each suggestion shows the
 * airport, its country and the flight category of the latest METAR. Enter opens the highlighted
 * airport, the button opens the full list with the typed words. With nothing typed it offers
 * the main Polish airports.
 */
import { Autocomplete } from '@base-ui/react/autocomplete';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { SUMMARY, useAirports, useWeather } from '../lib/data';
import { countryName } from '../lib/format';
import { t } from '../lib/i18n';
import { airportCity, airportName } from '../lib/names';
import { navigate, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';
import { searchAirports } from '../lib/search';
import type { Airport } from '../lib/types';
import { Icon } from './Icons';
import { Pill } from './Pill';

const LIMIT = 7;

interface AirportSearchProps {
  id: string;
  label: string;
  inline?: boolean;
  onDone?: () => void;
}

export function AirportSearch({ id, label, inline = false, onDone }: AirportSearchProps) {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  const [query, setQuery] = useState('');
  const all = airports.data?.airports;
  const typed = query.trim();

  const results = useMemo(() => {
    const list = all ?? [];
    if (typed) return searchAirports(list, typed).slice(0, LIMIT);
    return SUMMARY.featured.flatMap(
      (row) => list.find((airport) => airport.icao === row.icao) ?? [],
    );
  }, [all, typed]);

  const open = (airport: Airport) => {
    setQuery('');
    onDone?.();
    navigate(buildPath(locale, 'airport', airport.icao));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onDone?.();
    navigate(
      `${buildPath(locale, 'airports')}${typed ? `?q=${encodeURIComponent(typed)}` : ''}#list`,
    );
  };

  const list = (
    <>
      <Autocomplete.Empty className="search-empty">
        {typed ? t(locale, 'search.none', { query: typed }) : null}
      </Autocomplete.Empty>
      {!typed && results.length ? (
        <p className="search-hint">{t(locale, 'hero.boardCaption')}</p>
      ) : null}
      <Autocomplete.List className="popup-list">
        {(airport: Airport) => (
          <Autocomplete.Item
            key={airport.icao}
            value={airport}
            className="popup-item search-item"
            onClick={() => open(airport)}
          >
            <span className="search-code">{airport.iata || airport.icao}</span>
            <span className="search-place">
              <strong>{airportCity(airport, locale)}</strong>
              <small>
                {airportName(airport, locale)}, {countryName(airport.country, locale)}
              </small>
            </span>
            <Pill category={weather.data?.metars[airport.icao]?.flightCategory} />
          </Autocomplete.Item>
        )}
      </Autocomplete.List>
    </>
  );

  const popup: ReactNode = inline ? (
    <div className="search-inline">{list}</div>
  ) : (
    <Autocomplete.Portal>
      <Autocomplete.Positioner className="popup-layer" sideOffset={6} collisionPadding={12}>
        <Autocomplete.Popup className="popup search-popup">{list}</Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  );

  return (
    <form className="search" role="search" onSubmit={submit}>
      <Autocomplete.Root
        items={results}
        filter={null}
        value={query}
        onValueChange={(next, details) => {
          if (details.reason !== 'item-press') setQuery(next);
        }}
        itemToStringValue={(airport: Airport) => airportCity(airport, locale)}
        autoHighlight
        openOnInputClick
        inline={inline}
        {...(inline ? { open: true } : {})}
      >
        <label htmlFor={id}>{label}</label>
        <div className="search-row">
          <Autocomplete.InputGroup className="search-box">
            <Icon name="search" />
            <Autocomplete.Input
              id={id}
              type="search"
              className="search-input"
              placeholder={t(locale, 'hero.searchPlaceholder')}
            />
          </Autocomplete.InputGroup>
          <button type="submit" className="btn">
            {t(locale, 'hero.searchButton')}
          </button>
        </div>
        {popup}
      </Autocomplete.Root>
    </form>
  );
}
