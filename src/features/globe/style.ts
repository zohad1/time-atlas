import type {
  DataDrivenPropertyValueSpecification,
  FilterSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import { PIGMENTS } from '@/shared/pigments';

const EMPTY = { type: 'FeatureCollection' as const, features: [] };

export const inYear = (year: number): FilterSpecification => [
  'all',
  ['<=', ['get', 'f'], year],
  ['>=', ['get', 't'], year],
];

export const isState = (id: string | null, year: number): FilterSpecification => [
  'all',
  ['==', ['get', 'id'], id ?? ''],
  ['<=', ['get', 'f'], year],
  ['>=', ['get', 't'], year],
];

/** With a state selected, the others step back. */
export const fillOpacity = (
  selected: string | null,
): DataDrivenPropertyValueSpecification<number> =>
  selected ? ['case', ['==', ['get', 'id'], selected], 0.9, 0.42] : 0.76;

const pigmentColour = [
  'match',
  ['get', 'p'],
  ...PIGMENTS.flatMap(({ hex }, index) => [index, hex]),
  PIGMENTS[0].hex,
] as unknown as DataDrivenPropertyValueSpecification<string>;

export function globeStyle(year: number, sea: string): StyleSpecification {
  return {
    version: 8,
    projection: { type: 'globe' },
    sources: {
      relief: {
        type: 'raster',
        tiles: [`${window.location.origin}/relief/v1/{z}/{x}/{y}.webp`],
        tileSize: 512,
        maxzoom: 4,
      },
      territories: {
        type: 'geojson',
        data: EMPTY,
        tolerance: 0.4,
        maxzoom: 6,
      },
      labels: { type: 'geojson', data: EMPTY },
    },
    layers: [
      {
        id: 'sea',
        type: 'background',
        paint: {
          'background-color': sea,
          'background-color-transition': { duration: 900, delay: 0 },
        },
      },
      { id: 'relief', type: 'raster', source: 'relief', paint: { 'raster-fade-duration': 200 } },
      {
        id: 'territories',
        type: 'fill',
        source: 'territories',
        filter: inYear(year),
        paint: {
          'fill-color': pigmentColour,
          'fill-opacity': fillOpacity(null),
          'fill-opacity-transition': { duration: 250, delay: 0 },
        },
      },
      {
        id: 'borders',
        type: 'line',
        source: 'territories',
        filter: inYear(year),
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': '#1d1712',
          'line-opacity': 0.55,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 5, 1.4],
        },
      },
      {
        id: 'selected',
        type: 'line',
        source: 'territories',
        filter: isState(null, year),
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': '#fff6e0',
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 1.6, 5, 3],
        },
      },
      {
        id: 'names',
        type: 'symbol',
        source: 'labels',
        filter: inYear(year),
        layout: {
          'text-field': ['get', 'n'],
          'text-font': ['Forum'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            1,
            ['interpolate', ['linear'], ['sqrt', ['get', 'a']], 300, 9, 4500, 22],
            5,
            ['interpolate', ['linear'], ['sqrt', ['get', 'a']], 100, 14, 3000, 34],
          ],
          'text-max-width': 7,
          'text-line-height': 1,
          'text-padding': 6,
          'symbol-sort-key': ['-', ['get', 'a']],
        },
        paint: {
          'text-color': '#fffaf0',
          'text-halo-color': 'rgba(29, 20, 12, 0.72)',
          'text-halo-width': 1.3,
        },
      },
    ],
  };
}
