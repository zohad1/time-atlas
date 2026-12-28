import type { Polity, TimelineData } from '../../src/shared/types.ts';
import { FIRST_YEAR, LAST_YEAR } from '../../src/shared/year.ts';

/** A state is charted if it was ever among this many largest states. */
const TOP_RANK = 5;

export function areaInYear(polity: Pick<Polity, 'spans'>, year: number): number {
  return polity.spans.find((span) => span.from <= year && span.to >= year)?.area ?? 0;
}

function sampleYears(): number[] {
  const years: number[] = [];
  for (let year = FIRST_YEAR; year < -600; year += 40) years.push(year);
  for (let year = -600; year < 1000; year += 20) years.push(year === 0 ? 1 : year);
  for (let year = 1000; year < LAST_YEAR; year += 10) years.push(year);
  return [...years, LAST_YEAR];
}

export function buildTimeline(polities: Polity[]): TimelineData {
  const years = sampleYears();
  const charted = new Set<Polity>();
  for (const year of years) {
    polities
      .map((polity) => ({ polity, area: areaInYear(polity, year) }))
      .filter(({ area }) => area > 0)
      .sort((a, b) => b.area - a.area)
      .slice(0, TOP_RANK)
      .forEach(({ polity }) => {
        charted.add(polity);
      });
  }
  return {
    years,
    series: [...charted]
      .sort((a, b) => a.from - b.from)
      .map((polity) => ({
        id: polity.id,
        name: polity.name,
        pigment: polity.pigment,
        // Thousands of km², which is more precision than the chart can show.
        areas: years.map((year) => Math.round(areaInYear(polity, year) / 1000)),
      })),
  };
}
