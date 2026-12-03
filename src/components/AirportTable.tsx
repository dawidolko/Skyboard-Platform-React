/*
 * Airport table used by the list and the map alternative: codes link to the airport page, a
 * select button (map page) marks the airport on the map, and the METAR category and
 * temperature come from the latest snapshot. On phones each row becomes a labelled card.
 */
import { countryName, formatTemp } from '../lib/format';
import { t } from '../lib/i18n';
import { airportCity, airportName } from '../lib/names';
import { Link, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';
import type { Airport, Metar } from '../lib/types';
import { Pill } from './Pill';

interface AirportTableProps {
  rows: Airport[];
  metars: Record<string, Metar>;
  caption: string;
  selected?: string;
  onSelect?: (icao: string) => void;
}

export function AirportTable({ rows, metars, caption, selected, onSelect }: AirportTableProps) {
  const locale = useLocale();
  if (rows.length === 0) return <p className="muted">{t(locale, 'common.noResults')}</p>;
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
      <table className="table-stack">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t(locale, 'table.codes')}</th>
            <th scope="col">{t(locale, 'table.airport')}</th>
            <th scope="col">{t(locale, 'table.city')}</th>
            <th scope="col">{t(locale, 'table.country')}</th>
            <th scope="col">{t(locale, 'weather.temp')}</th>
            <th scope="col">{t(locale, 'weather.category')}</th>
            {onSelect ? (
              <th scope="col">
                <span className="sr-only">{t(locale, 'table.actions')}</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((airport) => (
            <tr
              key={airport.icao}
              className={airport.icao === selected ? 'is-selected' : undefined}
            >
              <th scope="row">
                <Link href={buildPath(locale, 'airport', airport.icao)} className="code-link">
                  <span className="code">{airport.iata}</span>
                  <span className="code-sub">{airport.icao}</span>
                </Link>
              </th>
              <td className="cell-wide" data-label={t(locale, 'table.airport')}>
                {airportName(airport, locale)}
              </td>
              <td data-label={t(locale, 'table.city')}>{airportCity(airport, locale)}</td>
              <td data-label={t(locale, 'table.country')}>
                {countryName(airport.country, locale)}
              </td>
              <td data-label={t(locale, 'weather.temp')}>{formatTemp(metars[airport.icao])}</td>
              <td data-label={t(locale, 'weather.category')}>
                <Pill category={metars[airport.icao]?.flightCategory} />
              </td>
              {onSelect ? (
                <td>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    aria-pressed={airport.icao === selected}
                    onClick={() => onSelect(airport.icao)}
                  >
                    {t(locale, airport.icao === selected ? 'table.selected' : 'table.show')}
                    <span className="sr-only"> {airport.iata}</span>
                  </button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
