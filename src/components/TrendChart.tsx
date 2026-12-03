/*
 * Line chart for a real 24 hour series: labelled axes, a readout panel inside the chart frame
 * (pointer, touch and arrow keys move the cursor), a table alternative and no colour-only
 * meaning. Drawn as SVG so it scales without a charting library.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatNumber } from '../lib/format';
import { intlLocale, t } from '../lib/i18n';
import { useLocale } from '../lib/router';

interface Point {
  t: number;
  value: number;
}

interface TrendChartProps {
  series: Point[];
  unit: string;
  title: string;
  valueLabel: string;
}

const H = 250;
const M = { left: 48, right: 28, top: 16, bottom: 32 };

function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const rough = span / (count - 1);
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? rough;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

export function TrendChart({ series, unit, title, valueLabel }: TrendChartProps) {
  const locale = useLocale();
  const id = useId();
  const [index, setIndex] = useState(Math.max(0, series.length - 1));
  const [keyboard, setKeyboard] = useState(false);
  const [W, setWidth] = useState(560);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = frame.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() =>
      setWidth(Math.max(200, Math.round(node.clientWidth))),
    );
    observer.observe(node);
    setWidth(Math.max(200, Math.round(node.clientWidth)));
    return () => observer.disconnect();
  }, []);
  if (series.length < 2) return <p className="muted">{t(locale, 'chart.noData')}</p>;

  const values = series.map((p) => p.value);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const t0 = series[0].t;
  const t1 = series[series.length - 1].t;
  const x = (time: number) => M.left + ((time - t0) / (t1 - t0 || 1)) * (W - M.left - M.right);
  const y = (value: number) =>
    H - M.bottom - ((value - yMin) / (yMax - yMin || 1)) * (H - M.top - M.bottom);
  const formatter = new Intl.DateTimeFormat(intlLocale(locale), {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Warsaw',
  });
  const hours: number[] = [];
  for (let time = Math.ceil(t0 / 21600) * 21600; time <= t1; time += 21600) hours.push(time);
  const path = series
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.t).toFixed(1)} ${y(p.value).toFixed(1)}`)
    .join('');
  const active = series[Math.min(index, series.length - 1)];

  const move = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    const time = t0 + ((ratio * W - M.left) / (W - M.left - M.right)) * (t1 - t0);
    let best = 0;
    series.forEach((p, i) => {
      if (Math.abs(p.t - time) < Math.abs(series[best].t - time)) best = i;
    });
    setKeyboard(false);
    setIndex(best);
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = series.length - 1;
    const map: Record<string, number> = {
      ArrowLeft: Math.max(0, index - 1),
      ArrowRight: Math.min(last, index + 1),
      Home: 0,
      End: last,
    };
    if (event.key in map) {
      event.preventDefault();
      setKeyboard(true);
      setIndex(map[event.key]);
    }
  };

  return (
    <figure className="chart">
      <figcaption className="chart-title">{title}</figcaption>
      <div
        ref={frame}
        className="chart-frame"
        tabIndex={0}
        role="group"
        aria-label={t(locale, 'chart.keys', { title })}
        aria-describedby={`${id}-readout`}
        onKeyDown={key}
      >
        <p id={`${id}-readout`} className="chart-readout" aria-live={keyboard ? 'polite' : 'off'}>
          <span className="chart-readout-time">{formatter.format(new Date(active.t * 1000))}</span>
          <span className="chart-readout-value">
            {valueLabel}: {formatNumber(active.value, locale)} {unit}
          </span>
        </p>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          className="chart-svg"
          aria-hidden="true"
          onPointerMove={move}
          onPointerDown={move}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={M.left} x2={W - M.right} y1={y(tick)} y2={y(tick)} className="chart-grid" />
              <text x={M.left - 8} y={y(tick) + 4} textAnchor="end" className="chart-tick">
                {formatNumber(tick, locale)}
              </text>
            </g>
          ))}
          {hours.map((time) => (
            <text key={time} x={x(time)} y={H - 10} textAnchor="middle" className="chart-tick">
              {formatter.format(new Date(time * 1000))}
            </text>
          ))}
          <text
            x={14}
            y={H / 2}
            transform={`rotate(-90 14 ${H / 2})`}
            textAnchor="middle"
            className="chart-axis"
          >
            {unit}
          </text>
          <path d={path} className="chart-line" />
          <line
            x1={x(active.t)}
            x2={x(active.t)}
            y1={M.top}
            y2={H - M.bottom}
            className="chart-cursor"
          />
          <circle cx={x(active.t)} cy={y(active.value)} r={5} className="chart-dot" />
        </svg>
      </div>
      <details className="chart-table">
        <summary>{t(locale, 'chart.table')}</summary>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label={t(locale, 'chart.table')}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">{t(locale, 'chart.colTime')}</th>
                <th scope="col">
                  {valueLabel} ({unit})
                </th>
              </tr>
            </thead>
            <tbody>
              {series.map((p) => (
                <tr key={p.t}>
                  <td>{formatter.format(new Date(p.t * 1000))}</td>
                  <td>{formatNumber(p.value, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
