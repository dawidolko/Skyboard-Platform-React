/*
 * Weather page: a photo header with the live counts and the Polish extremes, the four flight
 * categories in words, the 24 hour Polish trend, the airports under restricted conditions as
 * tiles, worst first, and a METAR table to filter, sort and page through.
 */
import { useMemo } from 'react';
import { Link as RouterLink } from '../lib/router';
import { AirportTiles } from '../components/AirportTiles';
import { CategoryFilter } from '../components/CategoryFilter';
import { CategoryHelp } from '../components/CategoryHelp';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { paginate, Pagination, readPaging } from '../components/Pagination';
import { Pill } from '../components/Pill';
import { SortField } from '../components/SortField';
import { SortHeader } from '../components/SortHeader';
import { SourceNote } from '../components/SourceNote';
import { TrendTabs } from '../components/TrendTabs';
import { SwitchField } from '../components/ui/SwitchField';
import { WindArrow } from '../components/WindArrow';
import { SUMMARY, useAirports, useWeather } from '../lib/data';
import { countryName, formatNumber, formatObserved, formatTemp, formatWind } from '../lib/format';
import { t, type MessageKey } from '../lib/i18n';
import { airportCity } from '../lib/names';
import { useLocale, useSearchParams } from '../lib/router';
import { buildPath } from '../lib/routes';
import { nextSort, readSort, sortAirports, type SortKey } from '../lib/sort';
import { CATEGORIES } from '../lib/types';

const SECTIONS: SectionDef[] = [
  { id: 'categories', label: 'weather.categories' },
  { id: 'trend', label: 'weather.trend' },
  { id: 'restricted', label: 'weather.restricted' },
  { id: 'table', label: 'weather.table' },
];

const COLUMNS: SortKey[] = ['airport', 'country', 'temp', 'wind', 'qnh', 'category'];

const CATEGORY_ORDER: Record<string, number> = { LIFR: 0, IFR: 1, MVFR: 2, VFR: 3 };

export function WeatherPage() {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  const [params, setParams] = useSearchParams();
  const sort = readSort(params);
  const category = params.get('cat') ?? '';
  const polandOnly = params.get('pl') === '1';
  const { page, pageSize } = readPaging(params);
  const { page: rPage, pageSize: rSize } = readPaging(params, 'r');

  const reported = useMemo(() => {
    const metars = weather.data?.metars ?? {};
    return (airports.data?.airports ?? []).filter(
      (a) => metars[a.icao] && (!polandOnly || a.country === 'PL'),
    );
  }, [airports.data, weather.data, polandOnly]);
  const perCategory = useMemo(() => {
    const found: Record<string, number> = {};
    for (const a of reported) {
      const key = weather.data?.metars[a.icao]?.flightCategory;
      if (key) found[key] = (found[key] ?? 0) + 1;
    }
    return found;
  }, [reported, weather.data]);
  const rows = useMemo(() => {
    const metars = weather.data?.metars ?? {};
    return sortAirports(
      category ? reported.filter((a) => metars[a.icao].flightCategory === category) : reported,
      metars,
      { sort: sort.sort ?? 'airport', dir: sort.dir },
      locale,
    );
  }, [reported, weather.data, category, sort.sort, sort.dir, locale]);

  const restricted = useMemo(() => {
    const metars = weather.data?.metars ?? {};
    return (airports.data?.airports ?? []).filter((a) => {
      const cat = metars[a.icao]?.flightCategory;
      return cat === 'IFR' || cat === 'LIFR';
    });
  }, [airports.data, weather.data]);

  const metars = weather.data?.metars ?? {};
  const onSort = (column: SortKey) => setParams(nextSort(sort, column));

  const place = (p: typeof SUMMARY.warmest) =>
    p ? ((locale === 'pl' ? (p.cityPl ?? p.city) : p.city) ?? p.icao) : '—';
  const figures = [
    {
      label: t(locale, 'stat.observed'),
      value: `${formatNumber(SUMMARY.observed, locale, 0)} / ${formatNumber(SUMMARY.airports, locale, 0)}`,
    },
    {
      label: t(locale, 'weather.restrictedShort'),
      value: formatNumber(SUMMARY.categories.IFR + SUMMARY.categories.LIFR, locale, 0),
    },
    {
      label: t(locale, 'weather.warmestIn', { city: place(SUMMARY.warmest) }),
      value: SUMMARY.warmest ? `${formatNumber(SUMMARY.warmest.tempC ?? 0, locale)}°C` : '—',
    },
    {
      label: t(locale, 'weather.coldestIn', { city: place(SUMMARY.coldest) }),
      value: SUMMARY.coldest ? `${formatNumber(SUMMARY.coldest.tempC ?? 0, locale)}°C` : '—',
    },
  ];

  const worst = useMemo(
    () =>
      [...restricted]
        .sort(
          (a, b) =>
            Number(b.country === 'PL') - Number(a.country === 'PL') ||
            (CATEGORY_ORDER[metars[a.icao]?.flightCategory ?? ''] ?? 9) -
              (CATEGORY_ORDER[metars[b.icao]?.flightCategory ?? ''] ?? 9),
        )
        .map((airport) => ({ airport, metar: metars[airport.icao] })),
    [restricted, metars],
  );

  const stamp = weather.data ? (
    <SourceNote source={weather.data.source} updatedAt={weather.data.updatedAt} />
  ) : null;

  return (
    <PageLayout
      title={t(locale, 'weather.title')}
      lead={t(locale, 'weather.lead')}
      sections={SECTIONS}
      next={['airports', 'map', 'board']}
      stamp={stamp}
      photo="head-clouds"
      figures={figures}
    >
      <Section
        id="categories"
        title={t(locale, 'weather.categories')}
        lead={t(locale, 'weather.categoriesLead')}
      >
        <dl className="legend-list">
          {CATEGORIES.map((c) => (
            <div key={c}>
              <dt>
                <Pill category={c} /> <span>{SUMMARY.categories[c]}</span>
              </dt>
              <dd>{t(locale, `cat.${c.toLowerCase()}Long` as MessageKey)}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="trend" title={t(locale, 'weather.trend')} lead={t(locale, 'weather.trendLead')}>
        <TrendTabs />
      </Section>

      <Section
        id="restricted"
        title={t(locale, 'weather.restricted')}
        lead={t(locale, 'weather.restrictedLead')}
      >
        {restricted.length === 0 ? (
          <p className="muted">{t(locale, 'home.watchNone')}</p>
        ) : (
          <>
            <AirportTiles
              label={t(locale, 'weather.restricted')}
              items={paginate(worst, rPage, rSize)}
            />
            <Pagination
              id="restricted"
              total={restricted.length}
              page={rPage}
              pageSize={rSize}
              onPage={(next) => setParams({ rpage: String(next) })}
              onSize={(size) => setParams({ rsize: String(size), rpage: null })}
            />
          </>
        )}
      </Section>

      <Section id="table" title={t(locale, 'weather.table')}>
        <form className="filters" onSubmit={(event) => event.preventDefault()}>
          <CategoryFilter
            value={category}
            counts={perCategory}
            total={reported.length}
            onChange={(cat) => setParams({ cat, page: null })}
          />
          <SwitchField
            id="weather-pl"
            label={t(locale, 'weather.polandOnly')}
            checked={polandOnly}
            onChange={(on) => setParams({ pl: on ? '1' : null, page: null })}
          />
          <SortField id="weather-sort" columns={COLUMNS} state={sort} onChange={setParams} />
        </form>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label={t(locale, 'weather.table')}
        >
          <table className="table-stack">
            <caption className="sr-only">{t(locale, 'weather.table')}</caption>
            <thead>
              <tr>
                <SortHeader column="airport" state={sort} onSort={onSort}>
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
                <SortHeader column="qnh" state={sort} onSort={onSort}>
                  {t(locale, 'weather.qnh')}
                </SortHeader>
                <SortHeader column="category" state={sort} onSort={onSort} extra={<CategoryHelp />}>
                  {t(locale, 'weather.category')}
                </SortHeader>
                <th scope="col">{t(locale, 'table.observed')}</th>
              </tr>
            </thead>
            <tbody>
              {paginate(rows, page, pageSize).map((a) => (
                <tr key={a.icao}>
                  <th scope="row">
                    <RouterLink href={buildPath(locale, 'airport', a.icao)} className="code-link">
                      <span className="code">{a.iata}</span>
                      <span className="code-sub">{airportCity(a, locale)}</span>
                    </RouterLink>
                  </th>
                  <td data-label={t(locale, 'table.country')}>{countryName(a.country, locale)}</td>
                  <td data-label={t(locale, 'weather.temp')}>{formatTemp(metars[a.icao])}</td>
                  <td data-label={t(locale, 'weather.wind')}>
                    <span className="wind">
                      <WindArrow from={metars[a.icao]?.windDir} />
                      {formatWind(metars[a.icao], locale)}
                    </span>
                  </td>
                  <td data-label={t(locale, 'weather.qnh')}>{metars[a.icao]?.qnhHpa ?? '—'}</td>
                  <td data-label={t(locale, 'weather.category')}>
                    <Pill category={metars[a.icao]?.flightCategory} />
                  </td>
                  <td data-label={t(locale, 'table.observed')}>
                    {formatObserved(metars[a.icao], locale)} UTC
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          id="weather"
          total={rows.length}
          page={page}
          pageSize={pageSize}
          onPage={(next) => setParams({ page: String(next) })}
          onSize={(size) => setParams({ size: String(size), page: null })}
        />
      </Section>
    </PageLayout>
  );
}
