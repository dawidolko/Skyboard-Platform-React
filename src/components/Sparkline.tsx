/*
 * Tiny inline trend line for stat tiles, drawn from real series only. Fewer than two points
 * render nothing. The accessible name states the range.
 */
interface SparklineProps {
  values: number[];
  label: string;
}

export function Sparkline({ values, label }: SparklineProps) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const width = 120;
  const height = 32;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - 3 - ((value - min) / span) * (height - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg
      className="spark"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      preserveAspectRatio="none"
    >
      <polygon
        points={`0,${height} ${points.join(' ')} ${width},${height}`}
        className="spark-area"
      />
      <polyline points={points.join(' ')} className="spark-line" />
    </svg>
  );
}
