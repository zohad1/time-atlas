import type { FeatureCollection, Point } from 'geojson';
import type { BorderChunk, Manifest, TerritoryCollection } from '@/shared/types';
import { fetchJson } from '../atlas/useResource';

export const DATA_ROOT = '/data/v1';

export type Labels = FeatureCollection<
  Point,
  TerritoryCollection['features'][number]['properties']
>;

export interface Borders {
  file: string;
  territories: TerritoryCollection;
  labels: Labels;
}

export const loadManifest = () => fetchJson<Manifest>(`${DATA_ROOT}/manifest.json`);

export function chunkForYear(chunks: BorderChunk[], year: number): BorderChunk | undefined {
  return chunks.find((chunk) => chunk.from <= year && chunk.to >= year);
}

export async function loadBorders({ file }: BorderChunk): Promise<Borders> {
  const territories = await fetchJson<TerritoryCollection>(`${DATA_ROOT}/${file}`);
  return { file, territories, labels: toLabels(territories) };
}

/** Fetches the eras on both sides, so that crossing into them needs no wait. */
export function prefetchNeighbours(chunks: BorderChunk[], current: BorderChunk): void {
  const index = chunks.indexOf(current);
  for (const neighbour of [chunks[index + 1], chunks[index - 1]]) {
    // A failed prefetch does not matter. The era is requested again when it is needed.
    if (neighbour) loadBorders(neighbour).catch(() => {});
  }
}

function toLabels({ features }: TerritoryCollection): Labels {
  return {
    type: 'FeatureCollection',
    features: features.map(({ properties }) => ({
      type: 'Feature',
      properties,
      geometry: { type: 'Point', coordinates: [properties.x, properties.y] },
    })),
  };
}
