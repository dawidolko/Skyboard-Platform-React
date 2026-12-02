/*
 * Static SVG scene of the airport map: country outlines from Natural Earth and one marker per
 * airport. Marker shape and the METAR flight category carry the meaning together, so colour is
 * never the only signal. Shared by the instant preview and the interactive map.
 */
import { project, type Outline } from '../lib/data';
import type { Airport, Metar } from '../lib/types';

export interface View {
  k: number;
  x: number;
  y: number;
}

export function markerShape(category: string | null | undefined): string {
  switch (category) {
    case 'VFR':
      return 'M-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z';
    case 'MVFR':
      return 'M-4.5 -4.5h9v9h-9Z';
    case 'IFR':
      return 'M0 -6.5L6.5 0L0 6.5L-6.5 0Z';
    case 'LIFR':
      return 'M0 -6.5L6.5 5.5H-6.5Z';
    default:
      return 'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z';
  }
}

export function viewBoxOf(outline: Outline, view: View): string {
  const w = outline.width / view.k;
  const h = outline.height / view.k;
  return `${view.x - w / 2} ${view.y - h / 2} ${w} ${h}`;
}

export function clampView(outline: Outline, view: View): View {
  const k = Math.min(14, Math.max(1, view.k));
  const halfW = outline.width / k / 2;
  const halfH = outline.height / k / 2;
  return {
    k,
    x: Math.min(outline.width - halfW, Math.max(halfW, view.x)),
    y: Math.min(outline.height - halfH, Math.max(halfH, view.y)),
  };
}

export function initialView(outline: Outline): View {
  const center = project(outline, 52, 19.5);
  return clampView(outline, { k: 2.6, x: center?.x ?? 500, y: center?.y ?? 450 });
}

interface SceneProps {
  outline: Outline;
  airports: Airport[];
  metars: Record<string, Metar>;
  selected?: string;
  view: View;
  labels?: boolean;
  onPick?: (icao: string) => void;
  onHover?: (icao: string | null) => void;
}

export function MapScene({
  outline,
  airports,
  metars,
  selected,
  view,
  labels = true,
  onPick,
  onHover,
}: SceneProps) {
  const scale = 1 / view.k;
  return (
    <>
      <rect x={-2000} y={-2000} width={5000} height={5000} className="map-sea" />
      {outline.countries.map((country) => (
        <path
          key={country.iso + country.name}
          d={country.d}
          className={country.iso === 'PL' ? 'map-land map-land-home' : 'map-land'}
        />
      ))}
      {airports.map((airport) => {
        const point = project(outline, airport.lat, airport.lon);
        if (!point) return null;
        const category = metars[airport.icao]?.flightCategory ?? null;
        const active = airport.icao === selected;
        return (
          <g
            key={airport.icao}
            transform={`translate(${point.x.toFixed(1)} ${point.y.toFixed(1)}) scale(${scale})`}
            className={`map-marker${active ? ' is-active' : ''}${onPick ? ' is-pick' : ''}`}
            onClick={onPick ? () => onPick(airport.icao) : undefined}
            onPointerEnter={onHover ? () => onHover(airport.icao) : undefined}
            onPointerLeave={onHover ? () => onHover(null) : undefined}
          >
            <circle r={14} className="map-hit" />
            {active ? <circle r={12} className="map-ring" /> : null}
            <path
              d={markerShape(category)}
              className={`map-dot cat-${(category ?? 'none').toLowerCase()}`}
            />
            {labels && airport.country === 'PL' && view.k >= 2 ? (
              <text x={9} y={-8} className="map-label">
                {airport.iata}
              </text>
            ) : null}
          </g>
        );
      })}
    </>
  );
}
