import { describe, expect, it } from 'vitest';
import { computeTotalHours, isActiveEntry, validateEntryTimes } from '@/lib/entries';

describe('computeTotalHours', () => {
  it('returns decimal hours rounded to 4 dp', () => {
    expect(computeTotalHours('2026-11-02T07:00:00Z', '2026-11-02T08:20:00Z')).toBe(1.3333);
  });

  it('caps at 36 hours', () => {
    expect(computeTotalHours('2026-11-02T00:00:00Z', '2026-11-05T00:00:00Z')).toBe(36);
  });

  it('returns 0 for reversed or invalid times', () => {
    expect(computeTotalHours('2026-11-02T08:00:00Z', '2026-11-02T07:00:00Z')).toBe(0);
    expect(computeTotalHours('nope', '2026-11-02T07:00:00Z')).toBe(0);
  });
});

describe('isActiveEntry', () => {
  it('is active only with a start and no end', () => {
    expect(isActiveEntry({ start_time: '2026-11-02T07:00:00Z', end_time: null })).toBe(true);
    expect(isActiveEntry({ start_time: '2026-11-02T07:00:00Z', end_time: '2026-11-02T08:00:00Z' })).toBe(false);
  });
});

describe('validateEntryTimes', () => {
  it('rejects an end before the start', () => {
    expect(validateEntryTimes('2026-11-02T08:00:00Z', '2026-11-02T07:00:00Z')).toMatch(/after/);
    expect(validateEntryTimes('2026-11-02T08:00:00Z', null)).toBeNull();
  });
});
