/*
 * Airports page: a photo header with the live counts, the Polish airports as tiles with their
 * latest METAR, a list to search, filter by country and flight category, sort and page through
 * with its state in the URL, and a per-country breakdown. Data comes from the OurAirports and
 * METAR snapshots.
 */
import { useMemo } from 'react';
import { AirportTable } from '../components/AirportTable';
import { AirportTiles } from '../components/AirportTiles';
import { CategoryFilter } from '../components/CategoryFilter';
import { Icon } from '../components/Icons';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { paginate, Pagination, readPaging } from '../components/Pagination';
import { SortField } from '../components/SortField';
import { SourceNote } from '../components/SourceNote';
import { SelectField } from '../components/ui/SelectField';
import { useAirports, useWeather } from '../lib/data';
import { countryName, formatNumber } from '../lib/format';
import { t } from '../lib/i18n';
import { airportCity } from '../lib/names';
import { Link, useLocale, useSearchParams } from '../lib/router';
import { buildPath } from '../lib/routes';
import { searchAirports } from '../lib/search';
import { nextSort, readSort, sortAirports } from '../lib/sort';

const SECTIONS: SectionDef[] = [
  { id: 'poland', label: 'airports.poland' },
  { id: 'list', label: 'airports.list' },
  { id: 'countries', label: 'airports.countries' },
];

export function AirportsPage() {
  const locale = useLocale();
  const airports = useAirports();
  const weather = useWeather();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const country = params.get('country') ?? '';
  const category = params.get('cat') ?? '';
  const sort = readSort(params);
  const { page, pageSize } = readPaging(params);
  const rows = airports.data?.airports ?? [];
  const metars = weather.data?.metars ?? {};

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of rows) map.set(a.country, (map.get(a.country) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [rows]);

  const matching = useMemo(
    () => searchAirports(rows, q).filter((a) => !country || a.country === country),
    [rows, q, country],
  );
  const perCategory = useMemo(() => {
    const found: Record<string, number> = {};
    for (const a of matching) {
      const key = metars[a.icao]?.flightCategory;
      if (key) found[key] = (found[key] ?? 0) + 1;
    }
    return found;
  }, [matching, metars]);
  const filtered = useMemo(
    () =>
      sortAirports(
        category ? matching.filter((a) => metars[a.icao]?.flightCategory === category) : matching,
        metars,
        { sort: sort.sort, dir: sort.dir },
        locale,
      ),
    [matching, metars, category, sort.sort, sort.dir, locale],
  );
  const narrowed = Boolean(q || country || category);

  const polish = useMemo(
    () =>
      rows
        .filter((a) => a.country === 'PL')
        .sort((a, b) => airportCity(a, locale).localeCompare(airportCity(b, locale), locale))
        .map((airport) => ({ airport, metar: metars[airport.icao] })),
    [rows, metars, locale],
  );

  const ready = Boolean(airports.data && weather.data);
  const figures = [
    { label: t(locale, 'airports.statTotal'), value: rows.length },
    { label: t(locale, 'airports.statCountries'), value: counts.length },
    { label: t(locale, 'airports.statPoland'), value: polish.length },
    { label: t(locale, 'airports.statObserved'), value: Object.keys(metars).length },
  ].map((figure) => ({ ...figure, value: ready ? formatNumber(figure.value, locale, 0) : '—' }));

  const stamp = airports.data ? (
    <SourceNote source={airports.data.source} updatedAt={airports.data.updatedAt} />
  ) : null;

  return (
    <PageLayout
      title={t(locale, 'airports.title')}
      lead={t(locale, 'airports.lead')}
      sections={SECTIONS}
      next={['weather', 'map', 'board']}
      stamp={stamp}
      photo="head-apron"
      figures={figures}
    >
      <Section
        id="poland"
        title={t(locale, 'airports.poland')}
        lead={t(locale, 'airports.polandLead')}
      >
        <div className="tiles-slot">
          {polish.length ? (
            <AirportTiles label={t(locale, 'airports.poland')} items={polish} />
          ) : (
            <p className="muted" role="status">
              {t(locale, 'common.loading')}
            </p>
          )}
        </div>
      </Section>

      <Section id="list" title={t(locale, 'airports.list')} lead={t(locale, 'airports.listLead')}>
        <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
          <div className="field">
            <label htmlFor="airport-q">{t(locale, 'airports.searchLabel')}</label>
            <input
              id="airport-q"
              type="search"
              value={q}
              placeholder={t(locale, 'airports.searchPlaceholder')}
              onChange={(event) => setParams({ q: event.target.value, page: null })}
            />
          </div>
          <SelectField
            id="airport-country"
            label={t(locale, 'airports.countryLabel')}
            value={country || 'all'}
            options={[
              { value: 'all', label: t(locale, 'airports.allCountries') },
              ...counts.map(([code, count]) => ({
                value: code,
                label: countryName(code, locale),
                note: String(count),
              })),
            ]}
            onChange={(code) => setParams({ country: code === 'all' ? null : code, page: null })}
          />
          <CategoryFilter
            value={category}
            counts={perCategory}
            total={matching.length}
            onChange={(cat) => setParams({ cat, page: null })}
          />
          <SortField
            id="airport-sort"
            columns={['airport', 'city', 'country', 'temp', 'wind', 'category']}
            state={sort}
            onChange={setParams}
          />
          {narrowed ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setParams({ q: null, country: null, cat: null, page: null })}
            >
              <Icon name="close" size={16} />
              {t(locale, 'filter.clear')}
            </button>
          ) : null}
        </form>
        {airports.isLoading ? (
          <p className="muted" role="status">
            {t(locale, 'common.loading')}
          </p>
        ) : (
          <>
            <AirportTable
              rows={paginate(filtered, page, pageSize)}
              metars={metars}
              caption={t(locale, 'airports.list')}
              sort={sort}
              onSort={(column) => setParams(nextSort(sort, column))}
            />
            <Pagination
              id="airports"
              total={filtered.length}
              page={page}
              pageSize={pageSize}
              onPage={(next) => setParams({ page: String(next) })}
              onSize={(size) => setParams({ size: String(size), page: null })}
            />
          </>
        )}
      </Section>

      <Section
        id="countries"
        title={t(locale, 'airports.countries')}
        lead={t(locale, 'airports.countriesLead')}
      >
        <ul className="country-grid">
          {counts.slice(0, 12).map(([code, count]) => (
            <li key={code}>
              <Link
                className="country-card"
                href={`${buildPath(locale, 'airports')}?country=${code}#list`}
              >
                <span className="country-name">{countryName(code, locale)}</span>
                <span className="country-count">{count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </PageLayout>
  );
}
