import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  City,
  Manifest,
  Polity,
  TerritoryCollection,
  TerritoryProperties,
} from '../shared/types.ts';
import { type Part, toParts } from './geometry.ts';

export interface IndexedTerritory {
  properties: TerritoryProperties;
  parts: Part[];
}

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

// Each path starts with a fixed folder, so the build knows exactly which files to deploy.
const serverData = (file: string) => path.join(process.cwd(), 'data', file);
const publicData = (file: string) => path.join(process.cwd(), 'public/data/v1', file);

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

export const getPolities = once(async () => {
  const polities = await readJson<Polity[]>(serverData('polities.json'));
  return { all: polities, byId: new Map(polities.map((polity) => [polity.id, polity])) };
});

export const getCities = once(() => readJson<City[]>(serverData('cities.json')));

export const getTerritories = once(async (): Promise<IndexedTerritory[]> => {
  const { chunks } = await readJson<Manifest>(publicData('manifest.json'));
  const collections = await Promise.all(
    chunks.map(({ file }) => readJson<TerritoryCollection>(publicData(file))),
  );
  return collections.flatMap(({ features }) =>
    features.map(({ properties, geometry }) => ({ properties, parts: toParts(geometry) })),
  );
});
