import { describe, expect, it } from 'vitest';
import { formatDateTime, formatElapsed, initials, shiftProgress } from '@/lib/time-format';

describe('formatElapsed', () => {
  it('formats HH:MM:SS and never goes negative', () => {
    const start = '2026-11-02T05:00:00Z';
    expect(formatElapsed(start, Date.parse('2026-11-02T06:02:03Z'))).toBe('01:02:03');
    expect(formatElapsed(start, Date.parse('2026-11-02T04:00:00Z'))).toBe('00:00:00');
  });
});

describe('shiftProgress', () => {
  it('fills over 8 hours and clamps', () => {
    expect(shiftProgress('2026-11-02T05:00:00Z', Date.parse('2026-11-02T09:00:00Z'))).toBe(0.5);
    expect(shiftProgress('2026-11-02T05:00:00Z', Date.parse('2026-11-03T05:00:00Z'))).toBe(1);
  });
});

describe('formatDateTime', () => {
  it('shows Namibian time as DD/MM/YYYY HH:MM', () => {
    expect(formatDateTime('2026-11-02T05:30:00Z')).toBe('02/11/2026 07:30');
  });
});

describe('initials', () => {
  it('takes up to two initials', () => {
    expect(initials('Elbie Engelbrecht')).toBe('EE');
    expect(initials('  ')).toBe('??');
  });
});
