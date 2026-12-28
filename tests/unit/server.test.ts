import type { MultiPolygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { containsPoint, distanceKm, toParts } from '@/server/geometry';
import { fillGaps, findGaps, mergeReigns } from '@/server/reigns';
import { fold, rank } from '@/server/search';
import type { Reign } from '@/shared/api';

const reign = (id: string, from: number, to: number): Reign => ({
  id,
  name: id,
  pigment: 0,
  from,
  to,
});
const ring = (min: number, max: number) => [
  [min, min],
  [max, min],
  [max, max],
  [min, max],
  [min, min],
];

describe('containsPoint', () => {
  const shape: MultiPolygon = {
    type: 'MultiPolygon',
    coordinates: [[ring(0, 10), ring(4, 6)], [ring(20, 22)]],
  };
  const parts = toParts(shape);

  it('respects holes and separate parts', () => {
    expect(containsPoint(parts, 1, 1)).toBe(true);
    expect(containsPoint(parts, 5, 5)).toBe(false);
    expect(containsPoint(parts, 21, 21)).toBe(true);
    expect(containsPoint(parts, 15, 15)).toBe(false);
  });

  it('gives every part its own box', () => {
    expect(parts.map(({ box }) => box)).toEqual([
      [0, 0, 10, 10],
      [20, 20, 22, 22],
    ]);
  });
});

it('measures distances on the globe', () => {
  // Islamabad to Lahore is about 270 km in a straight line.
  expect(distanceKm(33.684, 73.048, 31.55, 74.344)).toBeCloseTo(267, -1);
  expect(distanceKm(0, 179.9, 0, -179.9)).toBeLessThan(25);
});

describe('reigns', () => {
  it('joins consecutive records, also across the missing year 0', () => {
    expect(mergeReigns([reign('rome', 1, 50), reign('rome', -30, -1)])).toEqual([
      reign('rome', -30, 50),
    ]);
  });

  it('keeps an interrupted rule as two reigns', () => {
    const records = [
      reign('mughal', 1529, 1546),
      reign('sur', 1547, 1555),
      reign('mughal', 1556, 1740),
    ];
    expect(mergeReigns(records)).toEqual(records);
  });

  it('finds gaps, and none when the whole timeline is covered', () => {
    expect(findGaps([reign('a', -100, -1), reign('b', 10, 2024)])).toEqual([
      { from: -3400, to: -101 },
      { from: 1, to: 9 },
    ]);
    expect(findGaps([reign('a', -3400, 2024)])).toEqual([]);
  });

  it('uses nearby states only where nothing is known at the point itself', () => {
    expect(fillGaps([reign('a', 100, 200)], [reign('b', 150, 300)])).toEqual([
      reign('a', 100, 200),
      reign('b', 201, 300),
    ]);
  });
});

describe('search', () => {
  it('ignores accents and case', () => {
    expect(fold('São Tomé')).toBe('sao tome');
  });

  it('prefers better matches, then more important ones', () => {
    const candidates = ['Great Rome', 'Romeville', 'Rome', 'Prome'].map((text, i) => ({
      text,
      importance: i,
      value: text,
    }));
    expect(rank('rome', candidates, 10)).toEqual(['Rome', 'Romeville', 'Great Rome', 'Prome']);
    expect(rank('rome', candidates, 1)).toEqual(['Rome']);
    expect(rank('   ', candidates, 10)).toEqual([]);
  });
});
