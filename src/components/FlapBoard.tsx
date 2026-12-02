/*
 * Hero widget: a split-flap style board of the latest METAR for the main Polish airports,
 * taken from the bundled summary. Rows flip in once; reduced motion shows them at once.
 */
import { formatStamp, SUMMARY } from '../lib/data';
import { intlLocale, t } from '../lib/i18n';
import { Link, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';
import { Pill } from './Pill';

function Flap({ text, index }: { text: string; index: number }) {
  return (
    <span className="flap" style={{ ['--i' as string]: index }}>
      {text}
    </span>
  );
}

export function FlapBoard() {
  const locale = useLocale();
  return (
    <section className="flap-board" aria-labelledby="flap-title">
      <div className="flap-head">
        <h2 id="flap-title">{t(locale, 'hero.boardTitle')}</h2>
        <p>{formatStamp(SUMMARY.updatedAt, intlLocale(locale))} UTC</p>
      </div>
      <table className="flap-table">
        <caption className="sr-only">{t(locale, 'hero.boardCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t(locale, 'hero.colAirport')}</th>
            <th scope="col">{t(locale, 'weather.temp')}</th>
            <th scope="col">{t(locale, 'weather.wind')}</th>
            <th scope="col">{t(locale, 'weather.category')}</th>
          </tr>
        </thead>
        <tbody>
          {SUMMARY.featured.map((row, index) => (
            <tr key={row.icao}>
              <th scope="row">
                <Link href={buildPath(locale, 'airport', row.icao)} className="flap-link">
                  <Flap text={row.iata} index={index} />
                  <span className="flap-city">
                    {locale === 'pl' ? (row.cityPl ?? row.city) : row.city}
                  </span>
                </Link>
              </th>
              <td>{row.tempC !== null ? `${row.tempC}°C` : '—'}</td>
              <td>
                {row.windKt !== null
                  ? `${row.windDir !== null ? `${row.windDir}°` : t(locale, 'weather.variable')} ${row.windKt} kt`
                  : '—'}
              </td>
              <td>
                <Pill category={row.flightCategory} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
