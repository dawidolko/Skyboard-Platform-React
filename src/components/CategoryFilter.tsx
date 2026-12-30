/*
 * Flight category as a row of buttons with the number of airports in each (Base UI toggle
 * group): one is pressed at a time, the arrow keys move between them and "all" clears the
 * choice.
 */
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { CATEGORIES } from '../lib/types';

interface CategoryFilterProps {
  value: string;
  counts: Record<string, number>;
  total: number;
  onChange: (value: string | null) => void;
}

export function CategoryFilter({ value, counts, total, onChange }: CategoryFilterProps) {
  const locale = useLocale();
  return (
    <div className="field field-wide" role="group" aria-labelledby="category-filter-label">
      <span className="field-label" id="category-filter-label">
        {t(locale, 'weather.filterCategory')}
      </span>
      <ToggleGroup
        className="segments"
        aria-labelledby="category-filter-label"
        value={[value || 'all']}
        onValueChange={(next) => {
          const picked = next[0];
          onChange(picked && picked !== 'all' ? picked : null);
        }}
      >
        <Toggle value="all" className="segment">
          {t(locale, 'filter.all')} <span className="segment-count">{total}</span>
        </Toggle>
        {CATEGORIES.map((category) => (
          <Toggle key={category} value={category} className="segment">
            <span className={`dot dot-${category.toLowerCase()}`} aria-hidden="true" />
            {category} <span className="segment-count">{counts[category] ?? 0}</span>
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}
