/*
 * Weather page: category overview with the VFR/MVFR/IFR/LIFR legend, the 24 hour Polish trend,
 * the airports under restricted conditions and a sortable, filterable, paginated METAR table.
 */
import { useMemo } from 'react';
import { Link as RouterLink } from '../lib/router';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { paginate, Pagination, readPaging } from '../components/Pagination';
import { Pill } from '../components/Pill';
import { SourceNote } from '../components/SourceNote';
import { StatTile } from '../components/StatTile';
import { TrendChart } from '../components/TrendChart';
import { SUMMARY, useAirports, useWeather } from '../lib/data';
import { countryName, formatObserved, formatTemp, formatWind } from '../lib/format';
import { t, type MessageKey } from '../lib/i18n';
import { useLocale, useSearchParams } from '../lib/router';
import { buildPath } from '../lib/routes';
import { CATEGORIES } from '../lib/types';

const SECTIONS: SectionDef[] = [
  { id: 'overview', label: 'weather.overview' },
  { id: 'categories', label: 'weather.categories' },
  { id: 'trend', label: 'weather.trend' },
  { id: 'restricted', label: 'weather.restricted' },
  { id: 'table', label: 'weather.table' },
];

type SortKey = 'airport' | 'temp' | 'wind' | 'qnh' | 'category';

const CATEGORY_ORDER: Record<string, number> = { LIFR: 0, IFR: 1, MVFR: 2, VFR: 3 };

export function WeatherPage() {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  const [params, setParams] = useSearchParams();
  const sort = (params.get('sort') as SortKey | null) ?? 'airport';
  const dir = params.get('dir') === 'desc' ? 'desc' : 'asc';
  const category = params.get('cat') ?? '';
  const polandOnly = params.get('pl') === '1';
  const { page, pageSize } = readPaging(params);
  const { page: rPage, pageSize: rSize } = readPaging(params, 'r');

  const rows = useMemo(() => {
    const list = airports.data?.airports ?? [];
    const metars = weather.data?.metars ?? {};
    const filtered = list.filter((a) => {
      const metar = metars[a.icao];
      if (!metar) return false;
      if (polandOnly && a.country !== 'PL') return false;
      if (category && metar.flightCategory !== category) return false;
      return true;
    });
    const factor = dir === 'asc' ? 1 : -1;
    const value = (a: (typeof list)[number]): number | string => {
      const m = metars[a.icao];
      switch (sort) {
        case 'temp':
          return m.tempC ?? Number.NEGATIVE_INFINITY;
        case 'wind':
          return m.windKt ?? Number.NEGATIVE_INFINITY;
        case 'qnh':
          return m.qnhHpa ?? Number.NEGATIVE_INFINITY;
        case 'category':
          return CATEGORY_ORDER[m.flightCategory ?? ''] ?? 9;
        default:
          return a.iata;
      }
    };
    return filtered.sort((a, b) => {
      const va = value(a);
      const vb = value(b);
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * factor;
      return String(va).localeCompare(String(vb)) * factor;
    });
  }, [airports.data, weather.data, sort, dir, category, polandOnly]);

  const restricted = useMemo(() => {
    const metars = weather.data?.metars ?? {};
    return (airports.data?.airports ?? []).filter((a) => {
      const cat = metars[a.icao]?.flightCategory;
      return cat === 'IFR' || cat === 'LIFR';
    });
  }, [airports.data, weather.data]);

  const metars = weather.data?.metars ?? {};
  const header = (key: SortKey, label: MessageKey) => {
    const active = sort === key;
    return (
      <th scope="col" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <button
          type="button"
          className="sort-btn"
          onClick={() =>
            setParams({ sort: key, dir: active && dir === 'asc' ? 'desc' : 'asc', page: null })
          }
        >
          {t(locale, label)}
          <span aria-hidden="true">{active ? (dir === 'asc' ? ' ▲' : ' ▼') : ''}</span>
        </button>
      </th>
    );
  };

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
    >
      <Section id="overview" title={t(locale, 'weather.overview')}>
        <div className="tile-grid">
          <StatTile
            label={t(locale, 'stat.observed')}
            value={SUMMARY.observed}
            unit={` / ${SUMMARY.airports}`}
          />
          <StatTile
            label={t(locale, 'stat.restricted')}
            value={SUMMARY.categories.IFR + SUMMARY.categories.LIFR}
            caption={t(locale, 'stat.restrictedCaption')}
          />
          <StatTile
            label={t(locale, 'weather.warmest')}
            value={SUMMARY.warmest?.tempC ?? '—'}
            unit="°C"
            caption={SUMMARY.warmest?.icao}
          />
          <StatTile
            label={t(locale, 'weather.coldest')}
            value={SUMMARY.coldest?.tempC ?? '—'}
            unit="°C"
            caption={SUMMARY.coldest?.icao}
          />
        </div>
      </Section>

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
        <div className="two-col">
          <div className="card">
            <TrendChart
              series={SUMMARY.polishTempTrend}
              unit="°C"
              title={t(locale, 'home.trendTemp')}
              valueLabel={t(locale, 'weather.temp')}
            />
          </div>
          <div className="card">
            <TrendChart
              series={SUMMARY.polishWindTrend}
              unit="kt"
              title={t(locale, 'home.trendWind')}
              valueLabel={t(locale, 'weather.wind')}
            />
          </div>
        </div>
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
            <ul className="watch-list watch-wide">
              {paginate(restricted, rPage, rSize).map((a) => (
                <li key={a.icao}>
                  <RouterLink href={buildPath(locale, 'airport', a.icao)}>
                    <span className="code">{a.iata}</span> {a.city}
                  </RouterLink>
                  <span className="muted">{countryName(a.country, locale)}</span>
                  <Pill category={metars[a.icao]?.flightCategory} />
                </li>
              ))}
            </ul>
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
          <div className="field">
            <label htmlFor="weather-cat">{t(locale, 'weather.filterCategory')}</label>
            <select
              id="weather-cat"
              value={category}
              onChange={(event) => setParams({ cat: event.target.value, page: null })}
            >
              <option value="">{t(locale, 'weather.allCategories')}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field field-check">
            <input
              id="weather-pl"
              type="checkbox"
              checked={polandOnly}
              onChange={(event) => setParams({ pl: event.target.checked ? '1' : null, page: null })}
            />
            <label htmlFor="weather-pl">{t(locale, 'weather.polandOnly')}</label>
          </div>
        </form>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label={t(locale, 'weather.table')}
        >
          <table>
            <caption className="sr-only">{t(locale, 'weather.table')}</caption>
            <thead>
              <tr>
                {header('airport', 'table.airport')}
                <th scope="col">{t(locale, 'table.country')}</th>
                {header('temp', 'weather.temp')}
                {header('wind', 'weather.wind')}
                {header('qnh', 'weather.qnh')}
                {header('category', 'weather.category')}
                <th scope="col">{t(locale, 'table.observed')}</th>
              </tr>
            </thead>
            <tbody>
              {paginate(rows, page, pageSize).map((a) => (
                <tr key={a.icao}>
                  <th scope="row">
                    <RouterLink href={buildPath(locale, 'airport', a.icao)} className="code-link">
                      <span className="code">{a.iata}</span>
                      <span className="code-sub">{a.city}</span>
                    </RouterLink>
                  </th>
                  <td>{countryName(a.country, locale)}</td>
                  <td>{formatTemp(metars[a.icao])}</td>
                  <td>{formatWind(metars[a.icao])}</td>
                  <td>{metars[a.icao]?.qnhHpa ?? '—'}</td>
                  <td>
                    <Pill category={metars[a.icao]?.flightCategory} />
                  </td>
                  <td>{formatObserved(metars[a.icao], locale)} UTC</td>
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
