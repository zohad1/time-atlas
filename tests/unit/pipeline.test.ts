import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { chunkRanges, roundPolygons } from '../../pipeline/steps/borders';
import { assignPigments } from '../../pipeline/steps/pigments';
import {
  buildPolities,
  cleanName,
  type SourceFeature,
  type SourceProperties,
  slugify,
} from '../../pipeline/steps/polities';

const square = (x: number, y = 0, size = 1): Polygon => ({
  type: 'Polygon',
  coordinates: [
    [
      [x, y],
      [x + size, y],
      [x + size, y + size],
      [x, y + size],
      [x, y],
    ],
  ],
});

const record = (properties: Partial<SourceProperties>, geometry = square(0)): SourceFeature => ({
  type: 'Feature',
  properties: {
    Name: 'Rome',
    Type: 'POLITY',
    FromYear: 1,
    ToYear: 10,
    Area: 100,
    Wikipedia: null,
    MemberOf: '',
    ...properties,
  },
  geometry,
});

const build = (...features: SourceFeature[]) =>
  buildPolities({ type: 'FeatureCollection', features });

describe('names', () => {
  it('removes brackets only when they wrap the whole name', () => {
    expect(cleanName('(British Empire)')).toBe('British Empire');
    expect(cleanName('Hittites (Old Kingdom)')).toBe('Hittites (Old Kingdom)');
  });

  it('makes readable ids', () => {
    expect(slugify('Kingdom of Hawaiʻi')).toBe('kingdom-of-hawaii');
    expect(slugify('São Tomé & Príncipe')).toBe('sao-tome-principe');
  });
});

describe('buildPolities', () => {
  it('ignores parts and relations, so land is never counted twice', () => {
    const { polities } = build(
      record({ Name: '(British Empire)' }),
      record({ Name: 'British Ceylon', MemberOf: '(British Empire)' }),
      record({ Name: '(Alliance between A and B)', Type: 'RELATION' }),
    );
    expect(polities.map((polity) => polity.name)).toEqual(['British Empire']);
  });

  it('joins neighbouring records with the same borders', () => {
    const { polities } = build(
      record({ FromYear: 11, ToYear: 20 }),
      record({ FromYear: 1, ToYear: 10 }),
      record({ FromYear: 21, ToYear: 30, Area: 400 }, square(0, 0, 2)),
    );
    expect(polities[0]?.spans).toEqual([
      { from: 1, to: 20, area: 100 },
      { from: 21, to: 30, area: 400 },
    ]);
    expect(polities[0]?.peak).toEqual({ year: 21, area: 400 });
  });

  it('keeps a real gap in a state’s life', () => {
    const { polities } = build(record({}), record({ FromYear: 50, ToYear: 60 }));
    expect(polities[0]?.spans).toHaveLength(2);
  });

  it('gives Alexander his empire back', () => {
    const { polities } = build(
      record({ Name: 'Macedonian Empire', FromYear: -326, ToYear: -324, Area: 20 }),
      record({ Name: 'Ptolemaic Kingdom', FromYear: -326, ToYear: -324, Area: 480 }, square(5)),
      record({ Name: 'Ptolemaic Kingdom', FromYear: -307, ToYear: -302 }),
    );
    expect(polities.map(({ name, spans }) => [name, spans])).toEqual([
      ['Macedonian Empire', [{ from: -326, to: -324, area: 500 }]],
      ['Ptolemaic Kingdom', [{ from: -307, to: -302, area: 100 }]],
    ]);
  });

  it('reads "year 0" as 1 BCE at the end of a range', () => {
    const { polities } = build(record({ FromYear: -14, ToYear: 0 }), record({}));
    expect(polities[0]?.spans).toEqual([{ from: -14, to: 10, area: 100 }]);
  });
});

describe('assignPigments', () => {
  const at = (polityId: string, x: number, from = 1, to = 10) => ({
    polityId,
    from,
    to,
    area: 1,
    geometry: square(x),
  });

  it('gives neighbours different pigments', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `state-${i}`);
    const pigments = assignPigments(ids.map((id, i) => at(id, i * 0.1)));
    expect(new Set(pigments.values()).size).toBe(12);
  });

  it('is the same on every run', () => {
    const territories = [at('a', 0), at('b', 1), at('c', 40)];
    expect([...assignPigments(territories)]).toEqual([...assignPigments(territories)]);
  });
});

describe('borders', () => {
  it('covers every year once', () => {
    const ranges = chunkRanges();
    expect(ranges[0]?.from).toBe(-3400);
    expect(ranges.at(-1)?.to).toBe(2024);
    for (const [i, range] of ranges.slice(1).entries()) {
      expect(range.from).toBe((ranges[i]?.to ?? 0) + 1);
    }
  });

  it('drops rings that collapse when rounded', () => {
    expect(roundPolygons(square(0, 0, 0.001))).toEqual([]);
    expect(roundPolygons(square(0))).toHaveLength(1);
  });
});
