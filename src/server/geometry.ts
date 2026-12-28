import type { MultiPolygon, Position } from 'geojson';

export type Box = readonly [west: number, south: number, east: number, north: number];

export function boundingBox({ coordinates }: MultiPolygon): Box {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const polygon of coordinates) {
    for (const [x = 0, y = 0] of polygon[0] ?? []) {
      west = Math.min(west, x);
      south = Math.min(south, y);
      east = Math.max(east, x);
      north = Math.max(north, y);
    }
  }
  return [west, south, east, north];
}

export function boxContains([west, south, east, north]: Box, lng: number, lat: number): boolean {
  return lng >= west && lng <= east && lat >= south && lat <= north;
}

/** True when the point is inside an outer ring and not inside one of its holes. */
export function containsPoint({ coordinates }: MultiPolygon, lng: number, lat: number): boolean {
  return coordinates.some(([outer, ...holes]) => {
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
