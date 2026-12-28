import type { MultiPolygon, Position } from 'geojson';

export type Box = readonly [west: number, south: number, east: number, north: number];

/** One landmass with its own box. Most points can be ruled out by the box alone. */
export interface Part {
  box: Box;
  rings: Position[][];
}

/**
 * Splits a shape into parts. An empire with islands on every ocean has a box that covers the
 * whole world, so testing each part separately avoids nearly all of the exact work.
 */
export function toParts({ coordinates }: MultiPolygon): Part[] {
  return coordinates.map((rings) => ({ box: boundingBox(rings[0] ?? []), rings }));
}

function boundingBox(ring: Position[]): Box {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x = 0, y = 0] of ring) {
    west = Math.min(west, x);
    south = Math.min(south, y);
    east = Math.max(east, x);
    north = Math.max(north, y);
  }
  return [west, south, east, north];
}

/** True when the point is inside an outer ring and not inside one of its holes. */
export function containsPoint(parts: Part[], lng: number, lat: number): boolean {
  return parts.some(({ box: [west, south, east, north], rings: [outer, ...holes] }) => {
    if (lng < west || lng > east || lat < south || lat > north) return false;
    if (!outer || !ringContains(outer, lng, lat)) return false;
    return !holes.some((hole) => ringContains(hole, lng, lat));
  });
}

/** Ray casting: count how many edges a ray going east crosses. */
function ringContains(ring: Position[], lng: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi = 0, yi = 0] = ring[i] ?? [];
    const [xj = 0, yj = 0] = ring[j] ?? [];
    const crosses = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}
