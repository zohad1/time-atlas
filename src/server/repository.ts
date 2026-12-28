import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { City, Manifest, Polity, TerritoryCollection } from '../shared/types.ts';
import { type Box, boundingBox } from './geometry.ts';

export type IndexedTerritory = TerritoryCollection['features'][number] & { box: Box };

/** Reads a file once per server process. A failed read is not remembered, so it can be retried. */
function once<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => {
    pending ??= load().catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}

async function readJson<T>(...segments: string[]): Promise<T> {
  return JSON.parse(await readFile(path.join(process.cwd(), ...segments), 'utf8')) as T;
}

export const getPolities = once(async () => {
  const polities = await readJson<Polity[]>('data', 'polities.json');
  return { all: polities, byId: new Map(polities.map((polity) => [polity.id, polity])) };
});

export const getCities = once(() => readJson<City[]>('data', 'cities.json'));

export const getTerritories = once(async (): Promise<IndexedTerritory[]> => {
  const { chunks } = await readJson<Manifest>('public', 'data', 'v1', 'manifest.json');
  const collections = await Promise.all(
    chunks.map(({ file }) => readJson<TerritoryCollection>('public', 'data', 'v1', file)),
  );
  return collections.flatMap(({ features }) =>
    features.map((feature) => ({ ...feature, box: boundingBox(feature.geometry) })),
  );
});
