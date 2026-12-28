import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PIGMENTS } from '@/shared/pigments';
import type { Manifest, Polity, TerritoryCollection, TimelineData } from '@/shared/types';

const root = path.resolve(import.meta.dirname, '../..');
const read = <T>(file: string): T => JSON.parse(readFileSync(path.join(root, file), 'utf8'));

const manifest = read<Manifest>('public/data/v1/manifest.json');
const polities = read<Polity[]>('data/polities.json');
const chunks = manifest.chunks.map((chunk) => ({
  ...chunk,
  data: read<TerritoryCollection>(`public/data/v1/${chunk.file}`),
}));

/** The shipped files, checked against history that can be looked up. */
describe('shipped data', () => {
  it('has unique ids and no overlapping spans', () => {
    expect(new Set(polities.map((polity) => polity.id)).size).toBe(polities.length);
    for (const { id, spans } of polities) {
      for (const [i, span] of spans.slice(1).entries()) {
        expect(span.from, id).toBeGreaterThan(spans[i]?.to ?? Number.NEGATIVE_INFINITY);
      }
    }
  });

  it('never mentions year 0', () => {
    for (const { spans } of polities) {
      for (const { from, to } of spans) expect(from * to).not.toBe(0);
    }
  });

  it('draws nearly every territory that exists in an era', () => {
    for (const { from, to, data } of chunks) {
      const expected = polities.flatMap(({ spans }) =>
        spans.filter((span) => span.from <= to && span.to >= from),
      ).length;
      expect(data.features.length / expected).toBeGreaterThan(0.98);
    }
  });

  it('has closed rings, valid coordinates and valid pigments', () => {
    let problems = 0;
    for (const { data } of chunks) {
      for (const { geometry, properties } of data.features) {
        if (!PIGMENTS[properties.p]) problems++;
        for (const ring of geometry.coordinates.flat()) {
          const [first, last] = [ring[0], ring.at(-1)];
          if (first?.[0] !== last?.[0] || first?.[1] !== last?.[1]) problems++;
          if (ring.some(([x = 999, y = 999]) => Math.abs(x) > 180 || Math.abs(y) > 90)) problems++;
        }
      }
    }
    expect(problems).toBe(0);
  });

  it.each([
    ['mughal-empire', 1600],
    ['maurya-empire', -250],
    ['roman-empire', 117],
    ['mongol-empire', 1250],
    ['achaemenid-empire', -500],
    ['islamic-republic-of-pakistan', 2000],
  ])('%s exists in %i', (id, year) => {
    const polity = polities.find((candidate) => candidate.id === id);
    expect(polity?.spans.some((span) => span.from <= year && span.to >= year)).toBe(true);
  });

  it('charts the empires people expect to see', () => {
    const { series, years } = read<TimelineData>('public/data/v1/timeline.json');
    const ids = series.map((entry) => entry.id);
    expect(ids).toEqual(
      expect.arrayContaining(['roman-empire', 'mongol-empire', 'british-empire']),
    );
    for (const { areas } of series) expect(areas).toHaveLength(years.length);
  });
});
