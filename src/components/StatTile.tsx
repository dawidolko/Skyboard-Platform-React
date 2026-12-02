/*
 * Statistic tile with a label, a value that counts up on first view, an optional unit,
 * caption and sparkline. Every tile names the source and date through its caption.
 */
import type { ReactNode } from 'react';
import { useCountUp } from '../hooks/motion';

interface StatTileProps {
  label: string;
  value: number | string;
  unit?: string;
  caption?: string;
  children?: ReactNode;
}

function Counter({ value }: { value: number }) {
  return <>{useCountUp(value)}</>;
}

export function StatTile({ label, value, unit, caption, children }: StatTileProps) {
  return (
    <div className="stat-tile">
      <p className="stat-label">{label}</p>
      <p className="stat-value">
        {typeof value === 'number' ? <Counter value={value} /> : value}
        {unit ? <span className="stat-unit">{unit}</span> : null}
      </p>
      {caption ? <p className="stat-caption">{caption}</p> : null}
      {children}
    </div>
  );
}
