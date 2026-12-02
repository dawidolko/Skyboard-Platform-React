/*
 * Departures and arrivals board for one airport. Without the Worker it shows a clearly labelled
 * "not connected yet" state and no flights; with it, validated rows with pagination.
 */
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchBoard } from '../lib/board';
import { API_URL } from '../lib/config';
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { NotConnected } from './NotConnected';
import { paginate, Pagination } from './Pagination';

export function FlightBoard({ icao }: { icao: string }) {
  const locale = useLocale();
  const [tab, setTab] = useState<'departures' | 'arrivals'>('departures');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const query = useQuery({
    queryKey: ['board', icao],
    enabled: Boolean(API_URL),
    staleTime: 60_000,
    queryFn: () => fetchBoard(icao),
  });

  if (!API_URL || query.data?.status === 'not_connected') {
    return <NotConnected titleKey="board.notConnectedTitle" bodyKey="board.notConnectedBody" />;
  }
  if (query.isLoading) return <p role="status">{t(locale, 'common.loading')}</p>;
  if (query.isError || query.data?.status === 'error') {
    return <p role="alert">{t(locale, 'board.error')}</p>;
  }
  const flights = (tab === 'departures' ? query.data?.departures : query.data?.arrivals) ?? [];

  return (
    <div>
      <div className="tabs" role="group" aria-label={t(locale, 'board.direction')}>
        {(['departures', 'arrivals'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={tab === key ? 'btn' : 'btn btn-ghost'}
            aria-pressed={tab === key}
            onClick={() => {
              setTab(key);
              setPage(1);
            }}
          >
            {t(locale, key === 'departures' ? 'board.departures' : 'board.arrivals')}
          </button>
        ))}
      </div>
      {flights.length === 0 ? (
        <p className="muted">{t(locale, 'board.empty')}</p>
      ) : (
        <>
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label={t(locale, 'board.title')}
          >
            <table>
              <caption className="sr-only">{t(locale, 'board.title')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t(locale, 'board.colFlight')}</th>
                  <th scope="col">{t(locale, 'board.colPlace')}</th>
                  <th scope="col">{t(locale, 'board.colScheduled')}</th>
                  <th scope="col">{t(locale, 'board.colStatus')}</th>
                  <th scope="col">{t(locale, 'board.colGate')}</th>
                </tr>
              </thead>
              <tbody>
                {paginate(flights, page, pageSize).map((flight, index) => (
                  <tr key={`${flight.number}-${index}`}>
                    <th scope="row" className="code">
                      {flight.number}
                    </th>
                    <td>
                      {flight.movement?.airport?.name ?? flight.movement?.airport?.iata ?? '—'}
                    </td>
                    <td>{flight.movement?.scheduledTime?.local ?? '—'}</td>
                    <td>{flight.status ?? '—'}</td>
                    <td>{flight.movement?.gate ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            id="board"
            total={flights.length}
            page={page}
            pageSize={pageSize}
            onPage={setPage}
            onSize={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </>
      )}
    </div>
  );
}
