import { describe, expect, it } from 'vitest';
import {
  csvCell,
  dailySummary,
  daysInMonth,
  entriesPath,
  formatDate,
  formatTime,
  fromLocalInput,
  namibianDate,
  namibianDayRange,
  timesheetCsv,
  toLocalInput,
} from '@/lib/reports';
import { DEFAULT_TIME_RULES, type HydratedEntry, type Project } from '@/lib/schemas';

const projects: Project[] = [
  { id: 'p1', name: 'Hull repairs', proj_no: 'P1001' },
  { id: 'npt', name: 'Workshop', proj_no: 'NPT' },
];

const entry = (over: Partial<HydratedEntry>): HydratedEntry => ({
  id: 'e',
  employee_id: 'a',
  employee_name: 'Anna',
  project_id: 'p1',
  project_name: 'Hull repairs',
  task: 'Work',
  description: '',
  start_time: '2026-11-02T05:00:00.000Z', // 07:00 local, Monday
  end_time: '2026-11-02T15:00:00.000Z', // 17:00 local
  total_hours: 10,
  created_by: 'u',
  started_by_name: null,
  updated_at: '',
  ...over,
});

describe('Namibian dates', () => {
  it('builds day ranges on local midnight', () => {
    expect(namibianDayRange('2026-11-02')).toEqual({ from: '2026-11-01T22:00:00.000Z', to: '2026-11-02T21:59:59.999Z' });
  });

  it('gives the local date even late in the UTC day', () => {
    expect(namibianDate(0, Date.parse('2026-11-02T23:30:00Z'))).toBe('2026-11-03');
    expect(namibianDate(-1, Date.parse('2026-11-02T23:30:00Z'))).toBe('2026-11-02');
  });

  it('formats dates and times locally', () => {
    expect(formatDate('2026-11-02T23:30:00Z')).toBe('03/11/2026');
    expect(formatTime('2026-11-02T05:05:00Z')).toBe('07:05');
    expect(formatTime(null)).toBe('');
  });
});

describe('dailySummary', () => {
  it('classifies normal work and counts NPT separately', () => {
    const { rows, totals } = dailySummary(
      [
        entry({}),
        entry({ id: 'n', project_id: 'npt', project_name: 'Workshop', start_time: '2026-11-02T16:00:00Z', end_time: '2026-11-02T18:00:00Z', total_hours: 2 }),
        entry({ id: 'b', employee_id: 'b', employee_name: 'Ben', total_hours: 0, end_time: null }),
      ],
      projects,
      DEFAULT_TIME_RULES,
      new Set(),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: 'Anna', normal: 8.75, overtime: 0, npt: 2 });
    expect(totals.total).toBeCloseTo(10.75);
  });
});

describe('csv', () => {
  it('escapes quotes, commas and formula prefixes', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-5')).toBe("'-5");
    expect(csvCell(null)).toBe('');
  });

  it('exports rows plus a totals line', () => {
    const csv = timesheetCsv([entry({ started_by_name: 'Fred Foreman' })], projects, DEFAULT_TIME_RULES, new Set());
    const lines = csv.replace('﻿', '').split('\n');
    expect(lines[0]).toBe('Date,Employee,Started By,Start Time,End Time,Project No,Project,Normal,OT,DT,Total');
    expect(lines[1]).toBe('02/11/2026,Anna,Fred Foreman,07:00,17:00,P1001,Hull repairs,08:45,00:00,00:00,10:00');
    expect(lines[2]).toBe(',,,,,,Total,08:45,00:00,00:00,10:00');
  });
});

describe('local inputs and queries', () => {
  it('round-trips datetime-local values in Namibian time', () => {
    expect(toLocalInput('2026-11-02T05:30:00.000Z')).toBe('2026-11-02T07:30');
    expect(fromLocalInput('2026-11-02T07:30')).toBe('2026-11-02T05:30:00.000Z');
    expect(fromLocalInput('nonsense')).toBeNull();
    expect(toLocalInput(null)).toBe('');
  });

  it('builds entry paths from filters', () => {
    const path = entriesPath({ employeeId: 'e1', fromDate: '2026-11-02', toDate: '2026-11-03' }, 100, '2026-11-03T10:00:00.000Z');
    const q = new URLSearchParams(path.split('?')[1]);
    expect(q.get('employeeId')).toBe('e1');
    expect(q.get('from')).toBe('2026-11-01T22:00:00.000Z');
    expect(q.get('to')).toBe('2026-11-03T21:59:59.999Z');
    expect(q.get('cursor')).toBe('2026-11-03T10:00:00.000Z');
    expect(q.has('projectId')).toBe(false);
  });

  it('knows month lengths', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 11)).toBe(30);
  });
});
