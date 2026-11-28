import { describe, expect, it } from 'vitest';
import { classifyEntry, formatHours, paidHours, weightedHours } from '@/lib/timeRules';
import { DEFAULT_TIME_RULES } from '@/lib/schemas';

// Namibian local time is UTC+2: build entries from local wall-clock strings.
const local = (s: string) => `${s}+02:00`;
const entry = (start: string, end: string) => ({ start_time: local(start), end_time: local(end) });

// 2026-11-02 is a Monday, 11-06 Friday, 11-07 Saturday, 11-08 Sunday.
describe('classifyEntry', () => {
  it('splits a full Mon–Thu day into normal time and unpaid tea + lunch', () => {
    const c = classifyEntry(entry('2026-11-02T07:00:00', '2026-11-02T17:00:00'));
    expect(c).toEqual({ normal: 8.75, overtime: 0, double: 0, brk: 1.25 });
  });

  it('has no lunch on Friday and ends normal time at 16:00', () => {
    const c = classifyEntry(entry('2026-11-06T07:00:00', '2026-11-06T17:00:00'));
    expect(c.brk).toBe(0.25);
    expect(c.normal).toBe(8.75);
    expect(c.overtime).toBe(1);
  });

  it('classifies weekday time before and after hours as overtime', () => {
    const c = classifyEntry(entry('2026-11-02T05:00:00', '2026-11-02T07:30:00'));
    expect(c).toEqual({ normal: 0.5, overtime: 2, double: 0, brk: 0 });
  });

  it('treats Saturday as overtime and Sunday as double', () => {
    expect(classifyEntry(entry('2026-11-07T08:00:00', '2026-11-07T12:00:00')).overtime).toBe(4);
    expect(classifyEntry(entry('2026-11-08T08:00:00', '2026-11-08T12:00:00')).double).toBe(4);
  });

  it('pays public holidays at double time, including their usual break windows', () => {
    const c = classifyEntry(entry('2026-11-02T09:00:00', '2026-11-02T11:00:00'), DEFAULT_TIME_RULES, new Set(['2026-11-02']));
    expect(c).toEqual({ normal: 0, overtime: 0, double: 2, brk: 0 });
  });

  it('splits an entry that crosses midnight into the next day', () => {
    // Friday 22:00 → Saturday 02:00: after-hours overtime, then Saturday overtime.
    const c = classifyEntry(entry('2026-11-06T22:00:00', '2026-11-07T02:00:00'));
    expect(c.overtime).toBe(4);
    // Saturday 22:00 → Sunday 02:00: 2h overtime then 2h double.
    const s = classifyEntry(entry('2026-11-07T22:00:00', '2026-11-08T02:00:00'));
    expect(s).toEqual({ normal: 0, overtime: 2, double: 2, brk: 0 });
  });

  it('respects edited rules', () => {
    const rules = { ...DEFAULT_TIME_RULES, saturdayRate: 'double' as const, afterHoursRate: 'normal' as const };
    expect(classifyEntry(entry('2026-11-07T08:00:00', '2026-11-07T09:00:00'), rules).double).toBe(1);
    expect(classifyEntry(entry('2026-11-02T18:00:00', '2026-11-02T19:00:00'), rules).normal).toBe(1);
  });

  it('caps entries at 36 hours', () => {
    const c = classifyEntry(entry('2026-11-02T07:00:00', '2026-11-05T07:00:00'));
    expect(paidHours(c) + c.brk).toBe(36);
  });

  it('returns zeros for running, missing or reversed entries', () => {
    const zero = { normal: 0, overtime: 0, double: 0, brk: 0 };
    expect(classifyEntry({ start_time: local('2026-11-02T07:00:00'), end_time: null })).toEqual(zero);
    expect(classifyEntry(entry('2026-11-02T08:00:00', '2026-11-02T07:00:00'))).toEqual(zero);
  });

  it('gives the same result regardless of the input offset', () => {
    const a = classifyEntry({ start_time: '2026-11-02T05:00:00Z', end_time: '2026-11-02T15:00:00Z' });
    const b = classifyEntry(entry('2026-11-02T07:00:00', '2026-11-02T17:00:00'));
    expect(a).toEqual(b);
  });
});

describe('helpers', () => {
  it('computes paid and weighted hours', () => {
    const c = { normal: 8, overtime: 2, double: 1, brk: 1 };
    expect(paidHours(c)).toBe(11);
    expect(weightedHours(c, DEFAULT_TIME_RULES)).toBe(8 + 3 + 2);
  });

  it('formats decimal hours as HH:MM', () => {
    expect(formatHours(8.75)).toBe('08:45');
    expect(formatHours(0)).toBe('00:00');
    expect(formatHours(1.9999)).toBe('02:00');
  });
});
