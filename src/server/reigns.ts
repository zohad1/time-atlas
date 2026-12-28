import type { Reign } from '../shared/api.ts';
import { addYears, FIRST_YEAR, LAST_YEAR, yearsInclusive } from '../shared/year.ts';

const byStart = (a: Reign, b: Reign) => a.from - b.from || a.to - b.to;

/** Joins consecutive or overlapping records of the same state into one reign. */
export function mergeReigns(records: Reign[]): Reign[] {
  const latest = new Map<string, Reign>();
  const merged: Reign[] = [];
  for (const record of records.toSorted(byStart)) {
    const previous = latest.get(record.id);
    if (previous && yearsInclusive(previous.to, record.from) <= 2) {
      previous.to = Math.max(previous.to, record.to);
      continue;
    }
    const reign = { ...record };
    latest.set(record.id, reign);
    merged.push(reign);
  }
  return merged.sort(byStart);
}

/** Stretches of time that no reign covers. */
export function findGaps(reigns: Reign[]): { from: number; to: number }[] {
  const gaps: { from: number; to: number }[] = [];
  let next = FIRST_YEAR;
  for (const { from, to } of reigns.toSorted(byStart)) {
    if (from > next) gaps.push({ from: next, to: addYears(from, -1) });
    if (to >= LAST_YEAR) return gaps;
    next = Math.max(next, addYears(to, 1));
  }
  gaps.push({ from: next, to: LAST_YEAR });
  return gaps;
}

/** Fills the gaps in `direct` with the matching parts of `nearby`. */
export function fillGaps(direct: Reign[], nearby: Reign[]): Reign[] {
  const filled = findGaps(direct).flatMap((gap) =>
    nearby
      .filter((reign) => reign.from <= gap.to && reign.to >= gap.from)
      .map((reign) => ({
        ...reign,
        from: Math.max(reign.from, gap.from),
        to: Math.min(reign.to, gap.to),
      })),
  );
  return mergeReigns([...direct, ...filled]);
}
