'use client';

import { type GeoJSONSource, Map as MapLibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { wallColour } from '@/shared/eras';
import { type Selection, useAtlas } from '../atlas/store';
import {
  type Borders,
  chunkForYear,
  loadBorders,
  loadManifest,
  prefetchNeighbours,
} from './borders';
import styles from './Globe.module.css';
import { fillOpacity, globeStyle, inYear, isState } from './style';

setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

/** The sea is the wall colour of the era, much darker. */
const seaColour = (year: number) => mix(wallColour(year), '#0a1016', 0.62);

export default function Globe() {
  const container = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState<'webgl' | 'data' | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const { year } = useAtlas.getState();
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: container.current,
        style: globeStyle(year, seaColour(year)),
        center: [62, 26],
        zoom: globeZoom(),
        minZoom: 0.6,
        maxZoom: 7,
        maxPitch: 0,
        dragRotate: false,
        // Credits are part of the page, where they cannot cover the timeline.
        attributionControl: false,
      });
      map.setPadding(viewPadding());
    } catch {
      setProblem('webgl');
      return;
    }
    map.touchZoomRotate.disableRotation();
    // The page draws its own names, so screen readers get the panels instead of a blank canvas.
    map.getCanvas().setAttribute('aria-label', 'Globe. Click a place to see who ruled it.');

    const stop = connect(map, () => setProblem('data'));
    return () => {
      stop();
      map.remove();
    };
  }, []);

  return (
    <div className={styles.frame}>
      <div ref={container} className={styles.map} data-testid="globe" />
      {problem && (
        <p className={styles.problem} role="alert">
          {problem === 'webgl'
            ? 'The globe needs WebGL, which is switched off or not supported in this browser. Search still works.'
            : 'The borders for this period did not load. Check your connection, then move the timeline to try again.'}
        </p>
      )}
    </div>
  );
}

/** Space taken by the interface, so the globe is centred in what is left. */
function viewPadding() {
  const { selection, journeyId } = useAtlas.getState();
  const hasPanel = selection !== null || journeyId !== null;
  const { innerWidth: width, innerHeight: height } = window;
  if (width <= 760) {
    return { top: 150, right: 0, bottom: hasPanel ? height * 0.56 : 120, left: 0 };
  }
  return { top: 40, right: hasPanel ? 400 : 0, bottom: 170, left: width * 0.17 };
}

function globeZoom(): number {
  // The globe is about 163 px wide at zoom 0 and doubles with every level.
  const { innerWidth: width, innerHeight: height } = window;
  const diameter = width <= 760 ? Math.min(width * 0.94, height * 0.5) : height * 0.8;
  return Math.max(0.6, Math.log2(diameter / 163));
}

/** Keeps the map in step with the store. Everything here is imperative, so React never re-renders it. */
function connect(map: MapLibreMap, onDataProblem: () => void): () => void {
  const marker = new Marker({ element: createPin(), anchor: 'bottom' });
  let shown: Borders | null = null;
  /** A state that was just selected and should be flown to once its borders are loaded. */
  let flightTo: string | null = null;
  let frame = 0;
  let isRemoved = false;

  const applyYear = () => {
    const { year, selection, camera } = useAtlas.getState();
    const outlined = selectedState(selection) ?? (selection ? null : (camera?.highlight ?? null));
    for (const layer of ['territories', 'borders', 'names']) map.setFilter(layer, inYear(year));
    map.setFilter('selected', isState(outlined, year));
    map.setPaintProperty('sea', 'background-color', seaColour(year));
    map.setPaintProperty('territories', 'fill-opacity', fillOpacity(outlined));
  };

  const flyToSelectedState = () => {
    const { year } = useAtlas.getState();
    const target = shown?.territories.features.find(
      ({ properties: { id, f, t } }) => id === flightTo && f <= year && t >= year,
    )?.properties;
    if (!target) return;
    flightTo = null;
    // Larger states need more distance. One zoom level doubles the scale.
    const zoom = Math.max(1.4, Math.min(4.6, 13.2 - Math.log2(target.a) / 2));
    map.flyTo({
      center: [target.x, target.y],
      zoom,
      padding: viewPadding(),
      duration: 1800,
    });
  };

  const applySelection = (selection: Selection) => {
    flightTo = selectedState(selection);
    if (selection?.kind === 'place') {
      marker.setLngLat([selection.place.lng, selection.place.lat]).addTo(map);
    } else {
      marker.remove();
    }
  };

  const showYear = async () => {
    const { chunks } = await loadManifest();
    const chunk = chunkForYear(chunks, useAtlas.getState().year);
    if (!chunk || isRemoved) return;
    if (chunk.file !== shown?.file) {
      const borders = await loadBorders(chunk);
      // The year may have moved on to another era while this one was loading.
      const wanted = chunkForYear(chunks, useAtlas.getState().year);
      if (isRemoved || wanted !== chunk) return;
      shown = borders;
      (map.getSource('territories') as GeoJSONSource).setData(borders.territories);
      (map.getSource('labels') as GeoJSONSource).setData(borders.labels);
      prefetchNeighbours(chunks, chunk);
    }
    applyYear();
    flyToSelectedState();
  };

  const refresh = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => void showYear().catch(onDataProblem));
  };

  const fly = () => {
    const { camera } = useAtlas.getState();
    if (!camera) return;
    const { center, zoom } = camera;
    map.flyTo({ center, zoom, padding: viewPadding(), duration: 1800 });
  };

  map.once('load', () => {
    refresh();
    applySelection(useAtlas.getState().selection);
    fly();
  });
  map.on('click', ({ lngLat }) => {
    const { lng, lat } = lngLat.wrap();
    useAtlas.getState().select({ kind: 'place', place: { lat, lng } });
  });
  map.on('mouseenter', 'territories', () => {
    map.getCanvas().style.cursor = 'pointer';
  });
  map.on('mouseleave', 'territories', () => {
    map.getCanvas().style.cursor = '';
  });

  const unsubscribe = useAtlas.subscribe((state, previous) => {
    if (!map.isStyleLoaded() && !shown) return;
    if (state.year !== previous.year) refresh();
    if (state.selection !== previous.selection) {
      applySelection(state.selection);
      refresh();
      // A flight sets the padding itself. Otherwise make room for the panel gently.
      if (state.camera === previous.camera) {
        map.easeTo({ padding: viewPadding(), duration: 500 });
      }
    }
    if (state.camera !== previous.camera) {
      fly();
      refresh();
    }
  });

  return () => {
    isRemoved = true;
    cancelAnimationFrame(frame);
    unsubscribe();
  };
}

const selectedState = (selection: Selection) => (selection?.kind === 'state' ? selection.id : null);

function createPin(): HTMLElement {
  const pin = document.createElement('div');
  pin.className = styles.pin ?? '';
  return pin;
}

function mix(a: string, b: string, share: number): string {
  const channel = (hex: string, i: number) => Number.parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const mixed = [0, 1, 2].map((i) =>
    Math.round(channel(a, i) * (1 - share) + channel(b, i) * share),
  );
  return `rgb(${mixed.join(',')})`;
}
