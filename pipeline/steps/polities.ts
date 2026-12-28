import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { Polity, Span } from '../../src/shared/types.ts';
import { yearsInclusive } from '../../src/shared/year.ts';
import { CORRECTIONS } from '../corrections.ts';

export interface SourceProperties {
  Name: string;
  Type: 'POLITY' | 'RELATION';
  FromYear: number;
  ToYear: number;
  Area: number;
  Wikipedia: string | null;
  MemberOf: string;
}

export type SourceFeature = Feature<Polygon | MultiPolygon, SourceProperties>;
export type SourceCollection = FeatureCollection<Polygon | MultiPolygon, SourceProperties>;

export interface Territory extends Span {
  polityId: string;
  geometry: Polygon | MultiPolygon;
}

/**
 * The dataset stores an empire three ways: as a whole "(British Empire)", as its parts
 * ("British Ceylon"), and as relations ("Alliance between…"). Drawing all three would paint
 * the same land several times, so the atlas keeps only the outermost states.
 */
export function isTopLevel(properties: SourceProperties): boolean {
  return properties.Type === 'POLITY' && !properties.MemberOf;
}

/** Brackets mark a composite of several parts. They are not part of the name. */
export function cleanName(name: string): string {
  return name.replace(/^\((.*)\)$/, '$1').trim();
}

function correctedName({ Name, FromYear, ToYear }: SourceProperties): string {
  const name = cleanName(Name);
  const correction = CORRECTIONS.find(
    (entry) => entry.name === name && FromYear >= entry.from && ToYear <= entry.to,
  );
  return correction?.becomes ?? name;
}

export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[ʻʼ'’`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Some records end in "year 0", which does not exist. They mean 1 BCE (or 1 CE at the start). */
function withoutYearZero(from: number, to: number): { from: number; to: number } {
  return { from: from === 0 ? 1 : from, to: to === 0 ? -1 : to };
}

export function buildPolities(source: SourceCollection): {
  polities: Omit<Polity, 'pigment'>[];
  territories: Territory[];
} {
  const byName = Map.groupBy(
    source.features.filter((feature) => isTopLevel(feature.properties)),
    (feature) => correctedName(feature.properties),
  );

  const polities: Omit<Polity, 'pigment'>[] = [];
  const territories: Territory[] = [];
  const usedIds = new Set<string>();

  for (const [name, features] of [...byName].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
    const id = uniqueId(slugify(name), usedIds);
    const own = mergeUnchanged(id, features);
    territories.push(...own);

    const spans = own.map(({ from, to, area }) => ({ from, to, area }));
    const first = spans[0];
    const last = spans.at(-1);
    if (!first || !last) continue;
    const largest = spans.reduce((best, span) => (span.area > best.area ? span : best));

    polities.push({
      id,
      name,
      from: first.from,
      to: last.to,
      peak: { year: largest.from, area: largest.area },
      wikipedia: longestUsedArticle(features),
      spans,
    });
  }
  return { polities, territories };
}

function uniqueId(base: string, used: Set<string>): string {
  let id = base;
  for (let suffix = 2; used.has(id); suffix++) id = `${base}-${suffix}`;
  used.add(id);
  return id;
}

/** Joins neighbouring records that describe the same borders. */
function mergeUnchanged(polityId: string, features: SourceFeature[]): Territory[] {
  const sorted = features.toSorted((a, b) => a.properties.FromYear - b.properties.FromYear);
  const merged: Territory[] = [];
  let previousShape = '';

  for (const { properties, geometry } of sorted) {
    const { from, to } = withoutYearZero(properties.FromYear, properties.ToYear);
    if (from > to) continue;
    const shape = JSON.stringify(geometry.coordinates);
    const previous = merged.at(-1);
    if (previous?.from === from && previous.to === to) {
      // Two records for the same years are two halves of one state, so join them.
      previous.geometry = joinShapes(previous.geometry, geometry);
      previous.area += Math.round(properties.Area);
      previousShape = '';
      continue;
    }
    if (previous && shape === previousShape && yearsInclusive(previous.to, from) <= 2) {
      previous.to = to;
      continue;
    }
    previousShape = shape;
    merged.push({ polityId, from, to, area: Math.round(properties.Area), geometry });
  }
  return merged;
}

function joinShapes(a: Polygon | MultiPolygon, b: Polygon | MultiPolygon): MultiPolygon {
  const polygons = (shape: Polygon | MultiPolygon) =>
    shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates;
  return { type: 'MultiPolygon', coordinates: [...polygons(a), ...polygons(b)] };
}

function longestUsedArticle(features: SourceFeature[]): string | null {
  const years = new Map<string, number>();
  for (const { properties } of features) {
    if (!properties.Wikipedia) continue;
    const length = yearsInclusive(properties.FromYear || 1, properties.ToYear || -1);
    years.set(properties.Wikipedia, (years.get(properties.Wikipedia) ?? 0) + length);
  }
  return [...years].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
