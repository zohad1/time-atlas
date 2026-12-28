import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import mapshaper from 'mapshaper';
import polylabel from 'polylabel';
import type { BorderChunk, Polity, TerritoryCollection } from '../../src/shared/types.ts';
import { addYears, LAST_YEAR } from '../../src/shared/year.ts';
import { CHUNK_STARTS, COORDINATE_DECIMALS, SIMPLIFY_KEEP } from '../config.ts';
import type { Territory } from './polities.ts';

const SCALE = 10 ** COORDINATE_DECIMALS;

export function chunkRanges(): { from: number; to: number }[] {
  return CHUNK_STARTS.map((from, index) => {
    const next = CHUNK_STARTS[index + 1];
    return { from, to: next === undefined ? LAST_YEAR : addYears(next, -1) };
  });
}

/** Builds one border file per era. A territory that spans two eras appears in both. */
export async function buildBorderChunks(
  territories: Territory[],
  polities: Map<string, Polity>,
): Promise<{ chunk: BorderChunk; data: TerritoryCollection }[]> {
  const results = [];
  for (const { from, to } of chunkRanges()) {
    const inEra = territories.filter((territory) => territory.from <= to && territory.to >= from);
    results.push({
      chunk: { from, to, file: `borders/${from}_${to}.json` },
      data: await simplify(inEra, polities),
    });
  }
  return results;
}

async function simplify(
  territories: Territory[],
  polities: Map<string, Polity>,
): Promise<TerritoryCollection> {
  const input = {
    type: 'FeatureCollection',
    features: territories.map(({ geometry }, index) => ({
      type: 'Feature',
      properties: { index },
      geometry,
    })),
  };
  // Simplifying a whole era together keeps shared borders shared, so no gaps open between states.
  const output = await mapshaper.applyCommands(
    `-i in.json -simplify visvalingam weighted ${SIMPLIFY_KEEP} keep-shapes -o out.json format=geojson`,
    { 'in.json': JSON.stringify(input) },
  );
  const simplified = JSON.parse(String(output['out.json'])) as FeatureCollection<
    Polygon | MultiPolygon | null,
    { index: number }
  >;

  const features: TerritoryCollection['features'] = [];
  for (const { geometry, properties } of simplified.features) {
    const territory = territories[properties.index];
    const polity = territory && polities.get(territory.polityId);
    if (!territory || !polity || !geometry) continue;
    const coordinates = roundPolygons(geometry);
    if (coordinates.length === 0) continue;
    const [x, y] = labelPoint(coordinates);
    features.push({
      type: 'Feature',
      properties: {
        id: polity.id,
        n: polity.name,
        p: polity.pigment,
        f: territory.from,
        t: territory.to,
        a: territory.area,
        x,
        y,
      },
      geometry: { type: 'MultiPolygon', coordinates },
    } satisfies Feature);
  }
  // Largest first, so small states are drawn on top and stay clickable.
  features.sort((a, b) => b.properties.a - a.properties.a);
  return { type: 'FeatureCollection', features };
}

const round = (value: number) => Math.round(value * SCALE) / SCALE;

/** Rounds coordinates, then drops repeated points and rings that collapsed. */
export function roundPolygons(geometry: Polygon | MultiPolygon): Position[][][] {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const result: Position[][][] = [];
  for (const polygon of polygons) {
    const [outer, ...holes] = polygon.map(roundRing);
    if (outer && outer.length >= 4) {
      result.push([outer, ...holes.filter((ring) => ring.length >= 4)]);
    }
  }
  return result;
}

function roundRing(ring: Position[]): Position[] {
  const rounded: Position[] = [];
  for (const [lng = 0, lat = 0] of ring) {
    const point = [round(lng), round(lat)];
    const previous = rounded.at(-1);
    if (previous?.[0] !== point[0] || previous?.[1] !== point[1]) rounded.push(point);
  }
  return rounded;
}

/** The point deepest inside the largest polygon, so labels never land in the sea. */
function labelPoint(polygons: Position[][][]): [number, number] {
  let largest = polygons[0] ?? [];
  let largestArea = -1;
  for (const polygon of polygons) {
    const area = Math.abs(ringArea(polygon[0] ?? []));
    if (area > largestArea) {
      largest = polygon;
      largestArea = area;
    }
  }
  const [x = 0, y = 0] = polylabel(largest as [number, number][][], 0.25);
  return [round(x), round(y)];
}

/** Area with longitude shrunk by latitude, enough to compare polygons with each other. */
function ringArea(ring: Position[]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1 = 0, y1 = 0] = ring[i] ?? [];
    const [x2 = 0, y2 = 0] = ring[i + 1] ?? [];
    sum += (x2 - x1) * (Math.sin((y1 * Math.PI) / 180) + Math.sin((y2 * Math.PI) / 180));
  }
  return sum;
}
