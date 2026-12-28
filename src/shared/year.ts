/**
 * Years are plain integers: negative for BCE, positive for CE.
 * There is no year 0: 1 BCE (-1) is followed by 1 CE (1).
 */
export const FIRST_YEAR = -3400;
export const LAST_YEAR = 2024;

/** Clamps to the range of the atlas and steps over the non-existent year 0. */
export function toValidYear(value: number): number {
  const year = Math.min(LAST_YEAR, Math.max(FIRST_YEAR, Math.round(value)));
  return year === 0 ? 1 : year;
}

/** Moves by whole calendar years, so one step back from 1 CE is 1 BCE. */
export function addYears(year: number, delta: number): number {
  const moved = toOrdinal(year) + delta;
  return toValidYear(fromOrdinal(moved));
}

/** Number of calendar years from `from` to `to`, counting both ends. */
export function yearsInclusive(from: number, to: number): number {
  return toOrdinal(to) - toOrdinal(from) + 1;
}

export function formatYear(year: number): string {
  return year < 0 ? `${-year} BCE` : `${year} CE`;
}

/** Shows the era once when both ends share it: "1526–1857 CE", "27 BCE–476 CE". */
export function formatRange(from: number, to: number): string {
  if (from === to) return formatYear(from);
  if (from < 0 && to < 0) return `${-from}–${-to} BCE`;
  if (from > 0 && to > 0) return `${from}–${to} CE`;
  return `${formatYear(from)}–${formatYear(to)}`;
}

/** A gapless count of years, used only for arithmetic. 1 BCE is 0, 1 CE is 1. */
function toOrdinal(year: number): number {
  return year < 0 ? year + 1 : year;
}

function fromOrdinal(ordinal: number): number {
  return ordinal <= 0 ? ordinal - 1 : ordinal;
}
