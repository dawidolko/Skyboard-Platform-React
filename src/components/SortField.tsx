/*
 * The order of a list as a select, shown on phones where the table headers are folded away.
 */
import { t, type MessageKey } from '../lib/i18n';
import { useLocale } from '../lib/router';
import type { SortKey, SortState } from '../lib/sort';
import { SelectField } from './ui/SelectField';

const LABELS: Record<SortKey, MessageKey> = {
  airport: 'table.codesShort',
  city: 'table.city',
  country: 'table.country',
  temp: 'weather.temp',
  wind: 'weather.wind',
  qnh: 'weather.qnh',
  category: 'weather.category',
};

interface SortFieldProps {
  id: string;
  columns: SortKey[];
  state: SortState;
  onChange: (updates: Record<string, string | null>) => void;
}

export function SortField({ id, columns, state, onChange }: SortFieldProps) {
  const locale = useLocale();
  const options = [
    { value: 'none', label: t(locale, 'table.sortNone') },
    ...columns.flatMap((column) => [
      { value: `${column}-asc`, label: `${t(locale, LABELS[column])} ↑` },
      { value: `${column}-desc`, label: `${t(locale, LABELS[column])} ↓` },
    ]),
  ];
  return (
    <SelectField
      id={id}
      className="field phone-only"
      label={t(locale, 'table.sort')}
      value={state.sort ? `${state.sort}-${state.dir}` : 'none'}
      options={options}
      onChange={(value) => {
        const [sort, dir] = value.split('-');
        onChange(
          value === 'none' ? { sort: null, dir: null, page: null } : { sort, dir, page: null },
        );
      }}
    />
  );
}
