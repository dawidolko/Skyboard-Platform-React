/*
 * Interactive airport map loaded on demand: pointer drag and button zoom, reset, fullscreen
 * (all 44 px targets), keyboard panning and zooming on the focused frame, and a hover readout
 * kept inside the frame. Every airport is also reachable through the table beside the map.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import { t } from '../lib/i18n';
import { airportName } from '../lib/names';
import { useLocale } from '../lib/router';
import type { Outline } from '../lib/data';
import type { Airport, Metar } from '../lib/types';
import { Icon } from './Icons';
import { clampView, initialView, MapScene, viewBoxOf, type View } from './MapScene';

interface MapInteractiveProps {
  outline: Outline;
  airports: Airport[];
  metars: Record<string, Metar>;
  selected?: string;
  onPick: (icao: string) => void;
}

export default function MapInteractive({
  outline,
  airports,
  metars,
  selected,
  onPick,
}: MapInteractiveProps) {
  const locale = useLocale();
  const start = initialView(outline);
  const [view, setView] = useState<View>(start);
  const [hover, setHover] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null);

  const apply = useCallback((next: View) => setView(clampView(outline, next)), [outline]);
  const zoom = (factor: number) => apply({ ...view, k: view.k * factor });
  const reset = () => setView(start);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === frame.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!frame.current) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (frame.current.requestFullscreen) await frame.current.requestFullscreen();
    else setFullscreen((value) => !value);
  };

  const down = (event: PointerEvent<SVGSVGElement>) => {
    drag.current = { x: event.clientX, y: event.clientY, view, moved: false };
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const state = drag.current;
    const el = svg.current;
    if (!state || !el) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (!state.moved && Math.abs(dx) + Math.abs(dy) > 4) {
      state.moved = true;
      el.setPointerCapture(event.pointerId);
    }
    if (!state.moved) return;
    const rect = el.getBoundingClientRect();
    const unit = outline.width / state.view.k / rect.width;
    apply({ k: state.view.k, x: state.view.x - dx * unit, y: state.view.y - dy * unit });
  };
  const up = (event: PointerEvent<SVGSVGElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    window.setTimeout(() => {
      drag.current = null;
    }, 0);
  };
  const wheel = (event: WheelEvent<SVGSVGElement>) => {
    if (!event.ctrlKey && !event.metaKey && !fullscreen) return;
    zoom(event.deltaY < 0 ? 1.25 : 0.8);
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = outline.width / view.k / 6;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => apply({ ...view, x: view.x - step }),
      ArrowRight: () => apply({ ...view, x: view.x + step }),
      ArrowUp: () => apply({ ...view, y: view.y - step }),
      ArrowDown: () => apply({ ...view, y: view.y + step }),
      '+': () => zoom(1.4),
      '=': () => zoom(1.4),
      '-': () => zoom(0.71),
      '0': reset,
    };
    const action = moves[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  const hovered = hover ? airports.find((a) => a.icao === hover) : undefined;
  const hoveredMetar = hover ? metars[hover] : undefined;

  return (
    <div
      ref={frame}
      className={`map-frame${fullscreen ? ' is-full' : ''}${view.k > 1.05 ? ' is-zoomed' : ''}`}
      tabIndex={0}
      role="group"
      aria-label={t(locale, 'map.frameLabel')}
      aria-describedby="map-keys"
      onKeyDown={key}
    >
      <svg
        ref={svg}
        className="map-svg"
        viewBox={viewBoxOf(outline, view)}
        aria-hidden="true"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={wheel}
      >
        <MapScene
          outline={outline}
          airports={airports}
          metars={metars}
          selected={selected}
          view={view}
          onPick={(icao) => {
            if (!drag.current?.moved) onPick(icao);
          }}
          onHover={setHover}
        />
      </svg>

      <div className="map-controls" role="group" aria-label={t(locale, 'map.controls')}>
        <button
          type="button"
          className="map-btn"
          onClick={() => zoom(1.5)}
          aria-label={t(locale, 'map.zoomIn')}
          title={t(locale, 'map.zoomIn')}
        >
          <Icon name="plus" size={22} />
        </button>
        <button
          type="button"
          className="map-btn"
          onClick={() => zoom(0.67)}
          aria-label={t(locale, 'map.zoomOut')}
          title={t(locale, 'map.zoomOut')}
        >
          <Icon name="minus" size={22} />
        </button>
        <button
          type="button"
          className="map-btn"
          onClick={reset}
          aria-label={t(locale, 'map.reset')}
          title={t(locale, 'map.reset')}
        >
          <Icon name="reset" size={22} />
        </button>
        <button
          type="button"
          className="map-btn"
          onClick={toggleFullscreen}
          aria-label={t(locale, fullscreen ? 'map.exitFullscreen' : 'map.fullscreen')}
          title={t(locale, fullscreen ? 'map.exitFullscreen' : 'map.fullscreen')}
        >
          <Icon name={fullscreen ? 'shrink' : 'expand'} size={22} />
        </button>
      </div>

      {hovered ? (
        <p className="map-readout">
          <strong>{hovered.iata}</strong> {airportName(hovered, locale)}
          {hoveredMetar?.flightCategory ? ` · ${hoveredMetar.flightCategory}` : ''}
        </p>
      ) : null}
      <p id="map-keys" className="map-keys">
        {t(locale, 'map.keys')}
      </p>
    </div>
  );
}
