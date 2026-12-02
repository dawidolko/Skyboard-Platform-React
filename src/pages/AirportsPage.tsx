/*
 * Airports page: summary tiles, a searchable, filterable, paginated list with state in the URL
 * and a per-country breakdown. Data comes from the OurAirports and METAR snapshots.
 */
import { useMemo } from 'react';
import { AirportTable } from '../components/AirportTable';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { paginate, Pagination, readPaging } from '../components/Pagination';
import { SourceNote } from '../components/SourceNote';
import { StatTile } from '../components/StatTile';
import { useAirports, useWeather } from '../lib/data';
import { countryName } from '../lib/format';
import { t } from '../lib/i18n';
import { Link, useLocale, useSearchParams } from '../lib/router';
import { buildPath } from '../lib/routes';

const SECTIONS: SectionDef[] = [
  { id: 'overview', label: 'airports.overview' },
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
  const { page, pageSize } = readPaging(params);
  const rows = airports.data?.airports ?? [];
  const metars = weather.data?.metars ?? {};

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of rows) map.set(a.country, (map.get(a.country) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((a) => {
      if (country && a.country !== country) return false;
      if (!needle) return true;
      return `${a.iata} ${a.icao} ${a.city} ${a.name}`.toLowerCase().includes(needle);
    });
  }, [rows, q, country]);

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
    >
      <Section id="overview" title={t(locale, 'airports.overview')}>
        <div className="tile-grid">
          <StatTile label={t(locale, 'airports.statTotal')} value={rows.length} />
          <StatTile label={t(locale, 'airports.statCountries')} value={counts.length} />
          <StatTile
            label={t(locale, 'airports.statPoland')}
            value={rows.filter((a) => a.country === 'PL').length}
          />
          <StatTile label={t(locale, 'airports.statObserved')} value={Object.keys(metars).length} />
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
          <div className="field">
            <label htmlFor="airport-country">{t(locale, 'airports.countryLabel')}</label>
            <select
              id="airport-country"
              value={country}
              onChange={(event) => setParams({ country: event.target.value, page: null })}
            >
              <option value="">{t(locale, 'airports.allCountries')}</option>
              {counts.map(([code, count]) => (
                <option key={code} value={code}>
                  {countryName(code, locale)} ({count})
                </option>
              ))}
            </select>
          </div>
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
