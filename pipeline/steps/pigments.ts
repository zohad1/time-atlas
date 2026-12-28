import type { Position } from 'geojson';
import { PIGMENTS } from '../../src/shared/pigments.ts';
import type { Territory } from './polities.ts';

type Box = [west: number, south: number, east: number, north: number];

/** States closer than this look like neighbours on screen. */
const NEAR_DEGREES = 1.5;

/**
 * Gives every state one pigment for its whole life, avoiding pigments already used by states
 * that were near it at the same time. Larger and longer-lived states choose first.
 */
export function assignPigments(territories: Territory[]): Map<string, number> {
  const boxed = territories.map((territory) => ({ territory, box: boundingBox(territory) }));
  const conflicts = findConflicts(boxed);

  const weight = new Map<string, number>();
  for (const { polityId, area, from, to } of territories) {
    weight.set(polityId, (weight.get(polityId) ?? 0) + area * (to - from + 1));
  }

  const chosen = new Map<string, number>();
  const timesUsed = PIGMENTS.map(() => 0);
  for (const [id] of [...weight].sort((a, b) => b[1] - a[1])) {
    const clash = PIGMENTS.map(() => 0);
    for (const [other, years] of conflicts.get(id) ?? []) {
      const pigment = chosen.get(other);
      if (pigment !== undefined) clash[pigment] = (clash[pigment] ?? 0) + years;
    }
    const best = PIGMENTS.map((_, index) => index).sort(
      (a, b) =>
        (clash[a] ?? 0) - (clash[b] ?? 0) || (timesUsed[a] ?? 0) - (timesUsed[b] ?? 0) || a - b,
    )[0];
    if (best === undefined) throw new Error('No pigments defined');
    chosen.set(id, best);
    timesUsed[best] = (timesUsed[best] ?? 0) + 1;
  }
  return chosen;
}

/** For each state, the years it spent next to each other state. */
function findConflicts(items: { territory: Territory; box: Box }[]) {
  const conflicts = new Map<string, Map<string, number>>();
  const add = (a: string, b: string, years: number) => {
    const row = conflicts.get(a) ?? new Map<string, number>();
    row.set(b, (row.get(b) ?? 0) + years);
    conflicts.set(a, row);
  };

  const sorted = items.toSorted((a, b) => a.territory.from - b.territory.from);
  for (const [index, a] of sorted.entries()) {
    for (let next = index + 1; next < sorted.length; next++) {
      const b = sorted[next];
      if (!b || b.territory.from > a.territory.to) break;
      if (a.territory.polityId === b.territory.polityId || !areNear(a.box, b.box)) continue;
      const years = Math.min(a.territory.to, b.territory.to) - b.territory.from + 1;
      add(a.territory.polityId, b.territory.polityId, years);
      add(b.territory.polityId, a.territory.polityId, years);
    }
  }
  return conflicts;
}

function areNear(a: Box, b: Box): boolean {
  return (
    a[0] - NEAR_DEGREES <= b[2] &&
    b[0] - NEAR_DEGREES <= a[2] &&
    a[1] - NEAR_DEGREES <= b[3] &&
    b[1] - NEAR_DEGREES <= a[3]
  );
}

/** Box of the largest ring only, so overseas islands do not make the whole world a neighbour. */
function boundingBox({ geometry }: Territory): Box {
  const outerRings: Position[][] =
    geometry.type === 'Polygon'
      ? geometry.coordinates.slice(0, 1)
      : geometry.coordinates.flatMap((polygon) => polygon.slice(0, 1));
  let best: Box = [0, 0, 0, 0];
  let bestSize = -1;
  for (const ring of outerRings) {
    const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x = 0, y = 0] of ring) {
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
    }
    const size = (box[2] - box[0]) * (box[3] - box[1]);
    if (size > bestSize) {
      best = box;
      bestSize = size;
    }
  }
  return best;
}
