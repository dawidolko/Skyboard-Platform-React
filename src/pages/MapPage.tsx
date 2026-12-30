/*
 * Map page: the airport map with visible controls and a static preview, a side panel for the
 * selected airport (below the map on phones), the legend and a paginated table alternative.
 */
import { useMemo } from 'react';
import { AirportMap } from '../components/AirportMap';
import { AirportTable } from '../components/AirportTable';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { paginate, Pagination, readPaging } from '../components/Pagination';
import { Pill } from '../components/Pill';
import { SortField } from '../components/SortField';
import { SourceNote } from '../components/SourceNote';
import { SUMMARY, useAirports, useWeather } from '../lib/data';
import { countryName, formatNumber, formatTemp, formatWind } from '../lib/format';
import { t, type MessageKey } from '../lib/i18n';
import { airportCity, airportName } from '../lib/names';
import { Link, useLocale, useSearchParams } from '../lib/router';
import { buildPath } from '../lib/routes';
import { nextSort, readSort, sortAirports } from '../lib/sort';
import { CATEGORIES } from '../lib/types';
import { markerShape } from '../components/MapScene';

const SECTIONS: SectionDef[] = [
  { id: 'map', label: 'map.section' },
  { id: 'legend', label: 'map.legend' },
  { id: 'table', label: 'map.table' },
];

export function MapPage() {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  const [params, setParams] = useSearchParams();
  const selectedIcao = params.get('airport') ?? 'EPWA';
  const { page, pageSize } = readPaging(params);
  const sort = readSort(params);
  const rows = airports.data?.airports ?? [];
  const metars = weather.data?.metars ?? {};
  const selected = rows.find((a) => a.icao === selectedIcao);
  const metar = selected ? metars[selected.icao] : undefined;

  const sorted = useMemo(
    () =>
      sortAirports(
        [...rows].sort(
          (a, b) =>
            Number(b.country === 'PL') - Number(a.country === 'PL') || a.iata.localeCompare(b.iata),
        ),
        metars,
        { sort: sort.sort, dir: sort.dir },
        locale,
      ),
    [rows, metars, sort.sort, sort.dir, locale],
  );

  const pick = (icao: string) => setParams({ airport: icao });
  const stamp = weather.data ? (
    <SourceNote source={weather.data.source} updatedAt={weather.data.updatedAt} />
  ) : null;

  return (
    <PageLayout
      title={t(locale, 'map.title')}
      lead={t(locale, 'map.lead')}
      sections={SECTIONS}
      next={['airports', 'weather', 'board']}
      stamp={stamp}
      photo="head-night"
      figures={CATEGORIES.map((c) => ({
        label: `${c}: ${t(locale, `cat.${c.toLowerCase()}` as MessageKey)}`,
        value: formatNumber(SUMMARY.categories[c], locale, 0),
      }))}
    >
      <Section id="map" title={t(locale, 'map.section')}>
        <div className="map-layout">
          <div>
            {airports.data && weather.data ? (
              <AirportMap airports={rows} metars={metars} selected={selectedIcao} onPick={pick} />
            ) : (
              <div className="map-frame map-loading" aria-busy="true" />
            )}
            <p className="muted map-hint">{t(locale, 'map.keys')}</p>
          </div>
          <aside className="map-panel card" aria-label={t(locale, 'map.panel')}>
            {selected ? (
              <>
                <h3>
                  <span className="code">{selected.iata}</span> {airportName(selected, locale)}
                </h3>
                <p className="muted">
                  {airportCity(selected, locale)}, {countryName(selected.country, locale)} ·{' '}
                  {selected.icao}
                </p>
                <dl className="facts facts-compact">
                  <div>
                    <dt>{t(locale, 'weather.category')}</dt>
                    <dd>
                      <Pill category={metar?.flightCategory} />
                    </dd>
                  </div>
                  <div>
                    <dt>{t(locale, 'weather.temp')}</dt>
                    <dd>{formatTemp(metar)}</dd>
                  </div>
                  <div>
                    <dt>{t(locale, 'weather.wind')}</dt>
                    <dd>{formatWind(metar, locale)}</dd>
                  </div>
                  <div>
                    <dt>{t(locale, 'airport.elevation')}</dt>
                    <dd>{selected.elevationM !== null ? `${selected.elevationM} m` : '—'}</dd>
                  </div>
                </dl>
                <Link className="btn" href={buildPath(locale, 'airport', selected.icao)}>
                  {t(locale, 'map.openAirport')}
                </Link>
              </>
            ) : (
              <p className="muted">{t(locale, 'map.noSelection')}</p>
            )}
          </aside>
        </div>
      </Section>

      <Section id="legend" title={t(locale, 'map.legend')} lead={t(locale, 'map.legendLead')}>
        <ul className="legend-row">
          {CATEGORIES.map((c) => (
            <li key={c}>
              <svg viewBox="-9 -9 18 18" width={22} height={22} aria-hidden="true">
                <path d={markerShape(c)} className={`map-dot cat-${c.toLowerCase()}`} />
              </svg>
              <span>
                <strong>{c}</strong> {t(locale, `cat.${c.toLowerCase()}` as 'cat.vfr')}
              </span>
            </li>
          ))}
          <li>
            <svg viewBox="-9 -9 18 18" width={22} height={22} aria-hidden="true">
              <path d={markerShape(null)} className="map-dot cat-none" />
            </svg>
            <span>{t(locale, 'map.noReport')}</span>
          </li>
        </ul>
      </Section>

      <Section id="table" title={t(locale, 'map.table')} lead={t(locale, 'map.tableLead')}>
        <SortField
          id="map-sort"
          columns={['airport', 'city', 'country', 'temp', 'wind', 'category']}
          state={sort}
          onChange={setParams}
        />
        <AirportTable
          sort={sort}
          onSort={(column) => setParams(nextSort(sort, column))}
          rows={paginate(sorted, page, pageSize)}
          metars={metars}
          caption={t(locale, 'map.table')}
          selected={selectedIcao}
          onSelect={(icao) => {
            pick(icao);
            document.getElementById('map')?.scrollIntoView();
          }}
        />
        <Pagination
          id="map"
          total={sorted.length}
          page={page}
          pageSize={pageSize}
          onPage={(next) => setParams({ page: String(next) })}
          onSize={(size) => setParams({ size: String(size), page: null })}
        />
      </Section>
    </PageLayout>
  );
}
