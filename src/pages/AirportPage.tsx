/*
 * Airport page: a photo header with the current conditions, codes and position (OurAirports),
 * the latest METAR read out in words with a 24 hour temperature trend for Polish airports,
 * runways, the TAF forecast read out in words and a carousel of the ten nearest airports.
 */
import { useMemo } from 'react';
import { AirportStrip } from '../components/AirportStrip';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { Pill } from '../components/Pill';
import { SourceNote } from '../components/SourceNote';
import { StatTile } from '../components/StatTile';
import { TafForecast } from '../components/TafForecast';
import { TrendChart } from '../components/TrendChart';
import { distanceKm, useAirports, useTrend, useWeather } from '../lib/data';
import { countryName, formatNumber, formatObserved, formatTemp, formatWind } from '../lib/format';
import { t } from '../lib/i18n';
import { readMetar } from '../lib/metar';
import { airportCity, airportName, airportType, runwaySurface } from '../lib/names';
import { Link, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';
import { RELATED_AIRWISE_URL } from '../lib/support';
import { NotFoundPage } from './NotFoundPage';

const SECTIONS: SectionDef[] = [
  { id: 'overview', label: 'airport.overview' },
  { id: 'weather', label: 'airport.weather' },
  { id: 'forecast', label: 'airport.forecast' },
  { id: 'runways', label: 'airport.runways' },
  { id: 'nearby', label: 'airport.nearby' },
];

export function AirportPage({ icao }: { icao: string }) {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  const trend = useTrend();
  const airport = airports.data?.airports.find((a) => a.icao === icao);
  const metar = weather.data?.metars[icao];

  const nearby = useMemo(() => {
    if (!airport || !airports.data) return [];
    return airports.data.airports
      .filter((a) => a.icao !== airport.icao)
      .map((a) => ({ airport: a, km: distanceKm(airport, a) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 10);
  }, [airport, airports.data]);

  if (airports.isLoading) {
    return (
      <div className="container page">
        <p role="status">{t(locale, 'common.loading')}</p>
      </div>
    );
  }
  if (!airport) return <NotFoundPage />;

  const series = (trend.data?.series[icao] ?? [])
    .filter((p) => p.tempC !== null)
    .map((p) => ({ t: p.t, value: p.tempC as number }));
  const stamp = weather.data ? (
    <SourceNote source={weather.data.source} updatedAt={weather.data.updatedAt} />
  ) : null;

  return (
    <PageLayout
      title={`${airportName(airport, locale)} (${airport.iata})`}
      lead={t(locale, 'airport.lead', {
        icao: airport.icao,
        city: airportCity(airport, locale),
        country: countryName(airport.country, locale),
      })}
      sections={SECTIONS}
      next={['weather', 'map', 'airports']}
      stamp={stamp}
      breadcrumb={[{ label: t(locale, 'nav.airports'), href: buildPath(locale, 'airports') }]}
      photo="head-tower"
      figures={[
        { label: t(locale, 'weather.category'), value: metar?.flightCategory ?? '—' },
        { label: t(locale, 'weather.temp'), value: formatTemp(metar) },
        { label: t(locale, 'weather.wind'), value: formatWind(metar, locale) },
        {
          label: t(locale, 'airport.elevation'),
          value:
            airport.elevationM !== null ? `${formatNumber(airport.elevationM, locale, 0)} m` : '—',
        },
      ]}
    >
      <Section id="overview" title={t(locale, 'airport.overview')}>
        <dl className="facts">
          <div>
            <dt>{t(locale, 'table.codes')}</dt>
            <dd className="code">
              {airport.iata} / {airport.icao}
            </dd>
          </div>
          <div>
            <dt>{t(locale, 'airport.elevation')}</dt>
            <dd>{airport.elevationM !== null ? `${airport.elevationM} m` : '—'}</dd>
          </div>
          <div>
            <dt>{t(locale, 'airport.coordinates')}</dt>
            <dd>
              {formatNumber(airport.lat, locale, 4)}; {formatNumber(airport.lon, locale, 4)}
            </dd>
          </div>
          <div>
            <dt>{t(locale, 'airport.type')}</dt>
            <dd>{airportType(airport.type, locale)}</dd>
          </div>
        </dl>
        <p className="link-row">
          <a
            href={`https://ourairports.com/airports/${airport.icao}/`}
            rel="noopener noreferrer"
            target="_blank"
          >
            {t(locale, 'airport.ourairports')}
          </a>
          <a href={`${RELATED_AIRWISE_URL}/`} rel="noopener noreferrer" target="_blank">
            {t(locale, 'airport.airwise')}
          </a>
        </p>
      </Section>

      <Section id="weather" title={t(locale, 'airport.weather')}>
        {metar ? (
          <>
            <div className="tile-grid">
              <StatTile label={t(locale, 'weather.temp')} value={formatTemp(metar)} />
              <StatTile label={t(locale, 'weather.wind')} value={formatWind(metar, locale)} />
              <StatTile
                label={t(locale, 'weather.qnh')}
                value={metar.qnhHpa !== null ? `${metar.qnhHpa}` : '—'}
                unit=" hPa"
              />
              <div className="stat-tile">
                <p className="stat-label">{t(locale, 'weather.category')}</p>
                <p className="stat-value">
                  <Pill category={metar.flightCategory} />
                </p>
                <p className="stat-caption">
                  {t(locale, 'weather.observed', { time: formatObserved(metar, locale) })}
                </p>
              </div>
            </div>
            {metar.rawOb ? (
              <>
                <p className="raw-metar" aria-label={t(locale, 'weather.raw')}>
                  {metar.rawOb}
                </p>
                <div className="metar-reading">
                  <h3>{t(locale, 'metar.reading')}</h3>
                  <dl>
                    {readMetar(metar.rawOb, locale).map((line) => (
                      <div key={line.label}>
                        <dt>{line.label}</dt>
                        <dd>{line.text}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="muted">{t(locale, 'metar.readingNote')}</p>
                </div>
              </>
            ) : null}
            <p className="muted">
              <Link href={`${buildPath(locale, 'weather')}#categories`}>
                {t(locale, 'weather.explain')}
              </Link>
            </p>
            {series.length > 1 ? (
              <TrendChart
                series={series}
                unit="°C"
                title={t(locale, 'airport.trend')}
                valueLabel={t(locale, 'weather.temp')}
              />
            ) : (
              <p className="muted">{t(locale, 'airport.noTrend')}</p>
            )}
          </>
        ) : (
          <p className="muted">{t(locale, 'weather.unavailable')}</p>
        )}
      </Section>

      <Section
        id="forecast"
        title={t(locale, 'airport.forecast')}
        lead={t(locale, 'airport.forecastLead')}
      >
        <TafForecast icao={airport.icao} />
      </Section>

      <Section id="runways" title={t(locale, 'airport.runways')}>
        {airport.runways.length > 0 ? (
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label={t(locale, 'airport.runways')}
          >
            <table>
              <caption className="sr-only">{t(locale, 'airport.runways')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t(locale, 'runway.ident')}</th>
                  <th scope="col">{t(locale, 'runway.length')}</th>
                  <th scope="col">{t(locale, 'runway.width')}</th>
                  <th scope="col">{t(locale, 'runway.surface')}</th>
                </tr>
              </thead>
              <tbody>
                {airport.runways.map((runway) => (
                  <tr key={runway.ident}>
                    <th scope="row" className="code">
                      {runway.ident}
                    </th>
                    <td>{runway.lengthM !== null ? `${runway.lengthM} m` : '—'}</td>
                    <td>{runway.widthM !== null ? `${runway.widthM} m` : '—'}</td>
                    <td>{runwaySurface(runway.surface, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{t(locale, 'airport.noRunways')}</p>
        )}
      </Section>

      <Section
        id="nearby"
        title={t(locale, 'airport.nearby')}
        lead={t(locale, 'airport.nearbyLead')}
      >
        <AirportStrip
          key={airport.icao}
          id="nearby"
          label={t(locale, 'airport.nearby')}
          items={nearby.map(({ airport: other, km }) => ({
            airport: other,
            km,
            metar: weather.data?.metars[other.icao],
          }))}
        />
      </Section>
    </PageLayout>
  );
}
