import { describe, expect, it } from 'vitest';
import { addLocalDays, getLocalDateString } from './date-utils';

describe('date-utils', () => {
  it('formats local calendar date without UTC drift', () => {
    // 23:30 hora local el 1 de diciembre debe seguir siendo 2026-12-01
    const lateNight = new Date(2026, 11, 1, 23, 30, 0);
    expect(getLocalDateString(lateNight)).toBe('2026-12-01');
  });

  it('adds and subtracts days cleanly across month boundaries', () => {
    expect(addLocalDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addLocalDays('2026-12-01', -1)).toBe('2026-11-30');
  });
});
