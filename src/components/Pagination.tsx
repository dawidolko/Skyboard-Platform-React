/*
 * Pagination for long lists: a page-size choice (10, 25, 50), previous and next, numbered
 * pages with an ellipsis, and a "showing x-y of n" status. State is held by the caller so it
 * can live in the URL.
 */
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';

export const PAGE_SIZES = [10, 25, 50];

interface PaginationProps {
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
  id: string;
}

function windowed(current: number, last: number): Array<number | 'gap-start' | 'gap-end'> {
  const pages = new Set([1, last, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  const out: Array<number | 'gap-start' | 'gap-end'> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(i === 1 ? 'gap-start' : 'gap-end');
    out.push(p);
  });
  return out;
}

export function Pagination({ total, page, pageSize, onPage, onSize, id }: PaginationProps) {
  const locale = useLocale();
  const last = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, last);
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(total, current * pageSize);
  return (
    <div className="pagination">
      <p className="pagination-status" role="status">
        {t(locale, 'pager.showing', { from, to, total })}
      </p>
      <div className="pagination-size">
        <label htmlFor={`${id}-size`}>{t(locale, 'pager.perPage')}</label>
        <select id={`${id}-size`} value={pageSize} onChange={(e) => onSize(Number(e.target.value))}>
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </div>
      <nav aria-label={t(locale, 'pager.label')}>
        <ul className="pagination-list">
          <li>
            <button
              type="button"
              className="page-btn"
              disabled={current <= 1}
              onClick={() => onPage(current - 1)}
            >
              {t(locale, 'pager.previous')}
            </button>
          </li>
          {windowed(current, last).map((item) =>
            typeof item === 'number' ? (
              <li key={item}>
                <button
                  type="button"
                  className="page-btn page-num"
                  aria-current={item === current ? 'page' : undefined}
                  aria-label={t(locale, 'pager.page', { page: item })}
                  onClick={() => onPage(item)}
                >
                  {item}
                </button>
              </li>
            ) : (
              <li key={item} className="page-gap" aria-hidden="true">
                …
              </li>
            ),
          )}
          <li>
            <button
              type="button"
              className="page-btn"
              disabled={current >= last}
              onClick={() => onPage(current + 1)}
            >
              {t(locale, 'pager.next')}
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const last = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), last);
  return items.slice((current - 1) * pageSize, current * pageSize);
}

export function readPaging(
  params: URLSearchParams,
  prefix = '',
): { page: number; pageSize: number } {
  const size = Number(params.get(`${prefix}size`));
  const page = Number(params.get(`${prefix}page`));
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZES.includes(size) ? size : 10,
  };
}
