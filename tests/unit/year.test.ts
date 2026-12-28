import { describe, expect, it } from 'vitest';
import {
  addYears,
  FIRST_YEAR,
  formatRange,
  formatYear,
  LAST_YEAR,
  toValidYear,
  yearsInclusive,
} from '@/shared/year';

describe('year', () => {
  it('has no year 0', () => {
    expect(toValidYear(0)).toBe(1);
    expect(toValidYear(-0.4)).toBe(1);
    expect(addYears(1, -1)).toBe(-1);
    expect(addYears(-1, 1)).toBe(1);
  });

  it('crosses the BCE/CE line by the right number of years', () => {
    expect(addYears(-10, 20)).toBe(11);
    expect(yearsInclusive(-1, 1)).toBe(2);
    expect(yearsInclusive(-27, 14)).toBe(41);
  });

  it('stays inside the atlas', () => {
    expect(toValidYear(-9999)).toBe(FIRST_YEAR);
    expect(addYears(LAST_YEAR, 50)).toBe(LAST_YEAR);
  });

  it('formats years and ranges', () => {
    expect(formatYear(-3400)).toBe('3400 BCE');
    expect(formatRange(1526, 1857)).toBe('1526–1857 CE');
    expect(formatRange(-27, 476)).toBe('27 BCE–476 CE');
    expect(formatRange(-322, -185)).toBe('322–185 BCE');
    expect(formatRange(7, 7)).toBe('7 CE');
  });
});
