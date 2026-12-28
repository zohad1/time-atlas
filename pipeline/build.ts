/**
 * Builds every data file the site ships. Usage:
 *   npm run data:build            everything
 *   npm run data:build -- borders | relief
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Manifest, Polity } from '../src/shared/types.ts';
import { BORDERS_DIR, DATASET, RELIEF_DIR, SERVER_DATA_DIR } from './config.ts';
import { buildBorderChunks } from './steps/borders.ts';
import { buildCities } from './steps/cities.ts';
import { assignPigments } from './steps/pigments.ts';
import { buildPolities, type SourceCollection } from './steps/polities.ts';
import { buildReliefTiles } from './steps/relief.ts';
import { loadSource, readZipEntry } from './steps/sources.ts';
import { buildTimeline } from './steps/timeline.ts';

const parseJson = (bytes: Buffer) => JSON.parse(bytes.toString('utf8'));

async function writeJson(file: string, value: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const text = JSON.stringify(value);
  await writeFile(file, text);
  console.log(`  ${path.basename(file)}  ${Math.round(text.length / 1024)} KB`);
}

async function buildData(): Promise<void> {
  console.log('Reading Cliopatria…');
  const source: SourceCollection = parseJson(
    readZipEntry(await loadSource('borders'), 'cliopatria.geojson'),
  );
  const { polities: bare, territories } = buildPolities(source);
  const pigments = assignPigments(territories);
  const polities: Polity[] = bare.map((polity) => ({
    ...polity,
    pigment: pigments.get(polity.id) ?? 0,
  }));
  console.log(`${polities.length} states, ${territories.length} territories`);

  await rm(BORDERS_DIR, { recursive: true, force: true });
  const byId = new Map(polities.map((polity) => [polity.id, polity]));
  const chunks = await buildBorderChunks(territories, byId);
  for (const { chunk, data } of chunks) await writeJson(path.join(BORDERS_DIR, chunk.file), data);

  const manifest: Manifest = { dataset: DATASET, chunks: chunks.map(({ chunk }) => chunk) };
  await writeJson(path.join(BORDERS_DIR, 'manifest.json'), manifest);
  await writeJson(path.join(BORDERS_DIR, 'timeline.json'), buildTimeline(polities));
  await writeJson(path.join(SERVER_DATA_DIR, 'polities.json'), polities);
  await writeJson(
    path.join(SERVER_DATA_DIR, 'cities.json'),
    buildCities(parseJson(await loadSource('cities'))),
  );
}

async function buildRelief(): Promise<void> {
  console.log('Cutting relief tiles…');
  await rm(RELIEF_DIR, { recursive: true, force: true });
  const count = await buildReliefTiles(
    readZipEntry(await loadSource('relief'), '.tif'),
    parseJson(await loadSource('land')),
    RELIEF_DIR,
  );
  console.log(`  ${count} tiles`);
}

const only = process.argv[2];
if (!only || only === 'borders') await buildData();
if (!only || only === 'relief') await buildRelief();
