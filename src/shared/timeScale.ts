import { toValidYear } from './year.ts';

/**
 * Maps years to positions along the timeline, from 0 to 1.
 * Recent centuries get more room, because far more states and border changes are recorded.
 */
const STOPS = [
  [-3400, 0],
  [-1000, 0.12],
  [-1, 0.3],
  [1000, 0.5],
  [1500, 0.67],
  [1800, 0.83],
  [2024, 1],
] as const;

export function yearToPosition(year: number): number {
  return interpolate(year, 0, 1);
}

export function positionToYear(position: number): number {
  return toValidYear(interpolate(position, 1, 0));
}

function interpolate(value: number, input: 0 | 1, output: 0 | 1): number {
  const first = STOPS[0];
  const last = STOPS[STOPS.length - 1] ?? first;
  if (value <= first[input]) return first[output];
  for (let i = 1; i < STOPS.length; i++) {
    const start = STOPS[i - 1] ?? first;
    const end = STOPS[i] ?? last;
    if (value <= end[input]) {
      const share = (value - start[input]) / (end[input] - start[input]);
      return start[output] + share * (end[output] - start[output]);
    }
  }
  return last[output];
}
