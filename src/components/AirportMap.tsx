/*
 * Airport map wrapper: an instant static preview of the outline and markers with a clear
 * "Load interactive map" button; the interactive component (drag, zoom, fullscreen) loads only
 * after that click, so the page stays fast.
 */
import { lazy, Suspense, useState } from 'react';
import { useOutline } from '../lib/data';
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import type { Airport, Metar } from '../lib/types';
import { Icon } from './Icons';
import { initialView, MapScene, viewBoxOf } from './MapScene';

const MapInteractive = lazy(() => import('./MapInteractive'));

interface AirportMapProps {
  airports: Airport[];
  metars: Record<string, Metar>;
  selected?: string;
  onPick: (icao: string) => void;
}

export function AirportMap({ airports, metars, selected, onPick }: AirportMapProps) {
  const locale = useLocale();
  const [interactive, setInteractive] = useState(false);
  const outline = useOutline();

  if (outline.isError) return <p className="muted">{t(locale, 'map.failed')}</p>;
  if (!outline.data) {
    return <div className="map-frame map-loading" aria-busy="true" />;
  }
  const data = outline.data;
  const preview = (
    <div className="map-frame">
      <svg className="map-svg" viewBox={viewBoxOf(data, initialView(data))} aria-hidden="true">
        <MapScene
          outline={data}
          airports={airports}
          metars={metars}
          selected={selected}
          view={initialView(data)}
        />
      </svg>
      {!interactive ? (
        <button type="button" className="btn map-load" onClick={() => setInteractive(true)}>
          <Icon name="plane" />
          {t(locale, 'map.load')}
        </button>
      ) : null}
    </div>
  );

  if (!interactive) return preview;
  return (
    <Suspense fallback={preview}>
      <MapInteractive
        outline={data}
        airports={airports}
        metars={metars}
        selected={selected}
        onPick={onPick}
      />
    </Suspense>
  );
}
