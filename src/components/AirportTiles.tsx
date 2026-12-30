/*
 * Airports as a grid of compact tiles, each one link: the IATA code, the city in the visitor's
 * language, the temperature, the wind with its direction and the flight category of the latest
 * METAR, with an optional distance. The whole set is on screen, nothing hides behind a scroll.
 */
import { formatTemp, formatWind } from '../lib/format';
import { t } from '../lib/i18n';
import { airportCity } from '../lib/names';
import { Link, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';
import type { Airport, Metar } from '../lib/types';
import { Pill } from './Pill';
import { WindArrow } from './WindArrow';

export interface TileItem {
  airport: Airport;
  metar?: Metar;
  km?: number;
}

export function AirportTiles({ items, label }: { items: TileItem[]; label: string }) {
  const locale = useLocale();
  return (
    <ul className="tiles" aria-label={label}>
      {items.map(({ airport, metar, km }) => (
        <li key={airport.icao}>
          <Link className="tile" href={buildPath(locale, 'airport', airport.icao)}>
            <span className="tile-top">
              <span className="tile-code">{airport.iata || airport.icao}</span>
              <Pill category={metar?.flightCategory} />
            </span>
            <span className="tile-city">{airportCity(airport, locale)}</span>
            <span className="tile-values">
              <span className="tile-temp">{formatTemp(metar)}</span>
              <span className="tile-wind">
                <WindArrow from={metar?.windDir} />
                {formatWind(metar, locale)}
              </span>
            </span>
            {km !== undefined ? (
              <span className="tile-km">{t(locale, 'strip.km', { km: Math.round(km) })}</span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
