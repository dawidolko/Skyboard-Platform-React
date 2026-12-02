/*
 * Airport table used by the list and the map alternative: codes link to the airport page, a
 * select button (map page) marks the airport on the map, and the METAR category and
 * temperature come from the latest snapshot.
 */
import { countryName, formatTemp } from '../lib/format';
import { t } from '../lib/i18n';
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
      <table>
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
              <td>{airport.name}</td>
              <td>{airport.city}</td>
              <td>{countryName(airport.country, locale)}</td>
              <td>{formatTemp(metars[airport.icao])}</td>
              <td>
                <Pill category={metars[airport.icao]?.flightCategory} />
              </td>
              {onSelect ? (
                <td>
                  <button
                    type="button"
                    className="btn btn-small"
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
