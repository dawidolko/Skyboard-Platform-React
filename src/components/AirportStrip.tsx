/*
 * A carousel of airports as cards: the IATA code, the flight category, the airport and city
 * names in the visitor's language, and the temperature and wind of the latest METAR, with an
 * optional distance. Each card links to the airport page.
 */
import { Carousel } from './Carousel';
import { Pill } from './Pill';
import { countryName, formatTemp, formatWind } from '../lib/format';
import { t } from '../lib/i18n';
import { airportCity, airportName } from '../lib/names';
import { Link, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';
import type { Airport, Metar } from '../lib/types';

export interface StripItem {
  airport: Airport;
  metar?: Metar;
  km?: number;
}

interface AirportStripProps {
  id: string;
  label: string;
  items: StripItem[];
}

export function AirportStrip({ id, label, items }: AirportStripProps) {
  const locale = useLocale();
  return (
    <Carousel id={id} label={label}>
      {items.map(({ airport, metar, km }) => (
        <li key={airport.icao}>
          <article className="strip-card" data-cat={metar?.flightCategory?.toLowerCase() ?? 'none'}>
            <p className="strip-card-top">
              <span className="strip-card-code">{airport.iata || airport.icao}</span>
              <Pill category={metar?.flightCategory} />
            </p>
            <h3 className="strip-card-name">
              <Link href={buildPath(locale, 'airport', airport.icao)}>
                {airportName(airport, locale)}
              </Link>
            </h3>
            <p className="strip-card-where">
              {airportCity(airport, locale)}, {countryName(airport.country, locale)}
              {km !== undefined ? ` (${t(locale, 'strip.km', { km: Math.round(km) })})` : ''}
            </p>
            <dl className="strip-card-values">
              <div>
                <dt>{t(locale, 'weather.temp')}</dt>
                <dd>{formatTemp(metar)}</dd>
              </div>
              <div>
                <dt>{t(locale, 'weather.wind')}</dt>
                <dd>{formatWind(metar, locale)}</dd>
              </div>
            </dl>
          </article>
        </li>
      ))}
    </Carousel>
  );
}
