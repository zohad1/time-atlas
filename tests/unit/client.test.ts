import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildLink, parseLink } from '@/features/atlas/urlState';
import { JOURNEYS } from '@/features/journeys/journeys';
import { summary } from '@/features/panels/PlacePanel';
import { formatArea, shorten } from '@/features/panels/StatePanel';
import { layoutBands } from '@/features/timeline/draw';
import { positionToYear, yearToPosition } from '@/shared/timeScale';
import type { Polity, TimelineData } from '@/shared/types';
import { FIRST_YEAR, LAST_YEAR } from '@/shared/year';

const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));

describe('time scale', () => {
  it('returns every year to itself', () => {
    for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
      if (year !== 0) expect(positionToYear(yearToPosition(year))).toBe(year);
    }
  });

  it('stays inside the track', () => {
    expect(yearToPosition(-99999)).toBe(0);
    expect(yearToPosition(99999)).toBe(1);
  });
});

describe('links', () => {
  it('survive a round trip', () => {
    const selection = {
      kind: 'place',
      place: { lat: 33.684, lng: 73.048, name: 'São Tomé & co' },
    } as const;
    expect(parseLink(buildLink(-250, selection))).toEqual({ year: -250, selection });
    const state = { kind: 'state', id: 'mughal-empire' } as const;
    expect(parseLink(buildLink(1600, state))).toEqual({ year: 1600, selection: state });
  });

  it.each(['', '?year=0', '?year=1.5', '?year=', '?at=,', '?at=5', '?at=91,0', '?state=<b>'])(
    'ignore %j',
    (link) => {
      expect(parseLink(link)).toEqual({ selection: null });
    },
  );
});

describe('journeys', () => {
  const polities = new Map((read('data/polities.json') as Polity[]).map((p) => [p.id, p]));
  const stops = JOURNEYS.flatMap(({ stops }) => stops).filter((stop) => stop.state);

  it.each(stops.map((stop) => [stop.state, stop.year] as const))(
    '%s is on the map in %i',
    (id, year) => {
      const spans = polities.get(id ?? '')?.spans ?? [];
      expect(spans.some(({ from, to }) => from <= year && to >= year)).toBe(true);
    },
  );
});

describe('timeline chart', () => {
  it('keeps every band inside the strip', () => {
    const data = read('public/data/v1/timeline.json') as TimelineData;
    const { bands } = layoutBands(data, { width: 1000, height: 100 });
    for (const { top, bottom } of bands) {
      expect(Math.min(...top)).toBeGreaterThanOrEqual(-0.001);
      expect(Math.max(...bottom)).toBeLessThanOrEqual(100.001);
    }
  });
});

describe('text', () => {
  const reign = { id: 'a', name: 'A', pigment: 0, from: 1, to: 100 };

  it('sums up a place', () => {
    expect(summary([])).toContain('No recorded state');
    expect(summary([reign])).toBe('1 state in 100 years');
    expect(summary([reign, { ...reign, from: 200, to: 300 }])).toBe('1 state in 300 years');
  });

  it('rounds areas, because borders are estimates', () => {
    expect(formatArea(5_312_345)).toBe('5.3 million km²');
    expect(formatArea(23_456)).toBe('23,000 km²');
  });

  it('shortens to whole sentences', () => {
    expect(shorten('One. Two.')).toBe('One. Two.');
    const long = `${'a'.repeat(300)}. ${'b'.repeat(100)}.`;
    expect(shorten(long)).toBe(`${'a'.repeat(300)}.`);
    expect(shorten('No full stop')).toBe('No full stop');
  });
});
