/*
 * A table header cell that sorts: a button with an arrow for the direction, aria-sort on the
 * cell for screen readers and an optional extra such as the category help.
 */
import type { ReactNode } from 'react';
import type { SortKey, SortState } from '../lib/sort';
import { Icon } from './Icons';

interface SortHeaderProps {
  column: SortKey;
  state: SortState;
  onSort: (column: SortKey) => void;
  children: ReactNode;
  extra?: ReactNode;
}

export function SortHeader({ column, state, onSort, children, extra }: SortHeaderProps) {
  const active = state.sort === column;
  const direction = state.dir === 'asc' ? 'ascending' : 'descending';
  return (
    <th scope="col" aria-sort={active ? direction : 'none'}>
      <span className="th-tools">
        <button type="button" className="sort-btn" onClick={() => onSort(column)}>
          {children}
          <span className={`sort-arrow${active ? ` is-${state.dir}` : ''}`}>
            <Icon name="chevron-down" size={14} />
          </span>
        </button>
        {extra}
      </span>
    </th>
  );
}
