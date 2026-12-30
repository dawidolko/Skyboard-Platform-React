/*
 * Airport table used by the list and the map alternative: codes link to the airport page, a
 * select button (map page) marks the airport on the map, and the METAR category, temperature
 * and wind come from the latest snapshot. Column headers sort the list. On phones each row
 * becomes a labelled card, and SortField offers the same order as a select.
 */
import { countryName, formatTemp, formatWind } from '../lib/format';
import { t } from '../lib/i18n';
import { airportCity, airportName } from '../lib/names';
import { Link, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';
import type { SortKey, SortState } from '../lib/sort';
import type { Airport, Metar } from '../lib/types';
import { CategoryHelp } from './CategoryHelp';
import { Pill } from './Pill';
import { SortHeader } from './SortHeader';
import { WindArrow } from './WindArrow';

interface AirportTableProps {
  rows: Airport[];
  metars: Record<string, Metar>;
  caption: string;
  selected?: string;
  onSelect?: (icao: string) => void;
  sort: SortState;
  onSort: (column: SortKey) => void;
}

export function AirportTable({
  rows,
  metars,
  caption,
  selected,
  onSelect,
  sort,
  onSort,
}: AirportTableProps) {
  const locale = useLocale();
  if (rows.length === 0) return <p className="muted">{t(locale, 'common.noResults')}</p>;
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
      <table className="table-stack">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <SortHeader column="airport" state={sort} onSort={onSort}>
              {t(locale, 'table.codesShort')}
            </SortHeader>
            <SortHeader column="city" state={sort} onSort={onSort}>
              {t(locale, 'table.airport')}
            </SortHeader>
            <SortHeader column="country" state={sort} onSort={onSort}>
              {t(locale, 'table.country')}
            </SortHeader>
            <SortHeader column="temp" state={sort} onSort={onSort}>
              {t(locale, 'weather.temp')}
            </SortHeader>
            <SortHeader column="wind" state={sort} onSort={onSort}>
              {t(locale, 'weather.wind')}
            </SortHeader>
            <SortHeader column="category" state={sort} onSort={onSort} extra={<CategoryHelp />}>
              {t(locale, 'weather.category')}
            </SortHeader>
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
                <span className="cell-main">{airportCity(airport, locale)}</span>
                <span className="cell-sub">{airportName(airport, locale)}</span>
              </td>
              <td data-label={t(locale, 'table.country')}>
                {countryName(airport.country, locale)}
              </td>
              <td data-label={t(locale, 'weather.temp')}>{formatTemp(metars[airport.icao])}</td>
              <td data-label={t(locale, 'weather.wind')}>
                <span className="wind">
                  <WindArrow from={metars[airport.icao]?.windDir} />
                  {formatWind(metars[airport.icao], locale)}
                </span>
              </td>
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
