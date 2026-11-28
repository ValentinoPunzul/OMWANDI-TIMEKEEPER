import { isNptProject } from '@/lib/projects';
import { APP_TIME_ZONE, classifyEntry, formatHours } from '@/lib/timeRules';
import type { HydratedEntry, Project, TimeRules } from '@/lib/schemas';

/** Namibia is UTC+2 all year (no daylight saving). */
const NAMIBIA_OFFSET = '+02:00';

/**
 * Start and end of a calendar day in Namibian time, as ISO strings.
 * (The old report used UTC midnight, which cut off 00:00–02:00 local.)
 */
export function namibianDayRange(ymd: string): { from: string; to: string } {
  return {
    from: new Date(`${ymd}T00:00:00.000${NAMIBIA_OFFSET}`).toISOString(),
    to: new Date(`${ymd}T23:59:59.999${NAMIBIA_OFFSET}`).toISOString(),
  };
}

/** Today's date (YYYY-MM-DD) in Namibia, shifted by `offsetDays`. */
export function namibianDate(offsetDays = 0, nowMs: number = Date.now()): string {
  const d = new Date(nowMs + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

const partsFmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: APP_TIME_ZONE, ...opts });
const dateFmt = partsFmt({ day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFmt = partsFmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** DD/MM/YYYY in Namibian time. */
export const formatDate = (iso: string | null | undefined) => (iso ? dateFmt.format(new Date(iso)) : '');
/** HH:MM in Namibian time. */
export const formatTime = (iso: string | null | undefined) => (iso ? timeFmt.format(new Date(iso)) : '');

export interface DailyRow {
  employee_id: string;
  name: string;
  normal: number;
  overtime: number;
  double: number;
  npt: number;
  total: number;
}

export interface DailySummary {
  rows: DailyRow[];
  totals: Omit<DailyRow, 'employee_id' | 'name'>;
}

/**
 * Per-employee Normal / OT / DT / NPT for finished entries (old "Previous Day"
 * report). NPT entries count their full hours as NPT; others are classified.
 */
export function dailySummary(
  entries: readonly HydratedEntry[],
  projects: readonly Project[],
  rules: TimeRules,
  holidays: ReadonlySet<string>,
): DailySummary {
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const byEmployee = new Map<string, DailyRow>();

  for (const e of entries) {
    if (!e.end_time || !(e.total_hours > 0)) continue;
    const row =
      byEmployee.get(e.employee_id) ??
      { employee_id: e.employee_id, name: e.employee_name, normal: 0, overtime: 0, double: 0, npt: 0, total: 0 };
    if (isNptProject(projectById.get(e.project_id))) {
      row.npt += e.total_hours;
    } else {
      const c = classifyEntry(e, rules, holidays);
      row.normal += c.normal;
      row.overtime += c.overtime;
      row.double += c.double;
    }
    row.total = row.normal + row.overtime + row.double + row.npt;
    byEmployee.set(e.employee_id, row);
  }

  const rows = [...byEmployee.values()].sort((a, b) => a.name.localeCompare(b.name));
  const totals = rows.reduce(
    (t, r) => ({
      normal: t.normal + r.normal,
      overtime: t.overtime + r.overtime,
      double: t.double + r.double,
      npt: t.npt + r.npt,
      total: t.total + r.total,
    }),
    { normal: 0, overtime: 0, double: 0, npt: 0, total: 0 },
  );
  return { rows, totals };
}

/**
 * Escapes a CSV cell. Cells starting with = + - @ are prefixed with ' so
 * Excel does not run them as formulas (CSV injection).
 */
export function csvCell(value: unknown): string {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const CSV_HEADERS = ['Date', 'Employee', 'Started By', 'Start Time', 'End Time', 'Project No', 'Project', 'Normal', 'OT', 'DT', 'Total'];

/** Timesheet CSV in the old export's column layout, with a totals row and BOM for Excel. */
export function timesheetCsv(
  entries: readonly HydratedEntry[],
  projects: readonly Project[],
  rules: TimeRules,
  holidays: ReadonlySet<string>,
): string {
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const totals = { normal: 0, overtime: 0, double: 0, total: 0 };
  const lines = entries.map((e) => {
    const c = classifyEntry(e, rules, holidays);
    totals.normal += c.normal;
    totals.overtime += c.overtime;
    totals.double += c.double;
    totals.total += e.total_hours || 0;
    return [
      formatDate(e.start_time),
      e.employee_name,
      e.started_by_name ?? '',
      formatTime(e.start_time),
      formatTime(e.end_time),
      projectById.get(e.project_id)?.proj_no ?? '',
      e.project_name,
      formatHours(c.normal),
      formatHours(c.overtime),
      formatHours(c.double),
      formatHours(e.total_hours),
    ]
      .map(csvCell)
      .join(',');
  });
  lines.push(
    ['', '', '', '', '', '', 'Total', formatHours(totals.normal), formatHours(totals.overtime), formatHours(totals.double), formatHours(totals.total)]
      .map(csvCell)
      .join(','),
  );
  return `﻿${CSV_HEADERS.join(',')}\n${lines.join('\n')}`;
}

/** ISO → value for `<input type="datetime-local">` in Namibian time (YYYY-MM-DDTHH:MM). */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const shifted = new Date(new Date(iso).getTime() + 2 * 3_600_000);
  return shifted.toISOString().slice(0, 16);
}

/** `<input type="datetime-local">` value (Namibian time) → ISO, or null if invalid. */
export function fromLocalInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00${NAMIBIA_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export interface EntryFilters {
  employeeId?: string;
  projectId?: string;
  /** YYYY-MM-DD, Namibian calendar day (inclusive). */
  fromDate?: string;
  toDate?: string;
}

/** Query string for GET /api/entries from the timesheet filters. */
export function entriesPath(filters: EntryFilters, limit: number, cursor?: string | null): string {
  const params = new URLSearchParams({ limit: String(limit) });
  if (filters.employeeId) params.set('employeeId', filters.employeeId);
  if (filters.projectId) params.set('projectId', filters.projectId);
  if (filters.fromDate) params.set('from', namibianDayRange(filters.fromDate).from);
  if (filters.toDate) params.set('to', namibianDayRange(filters.toDate).to);
  if (cursor) params.set('cursor', cursor);
  return `/api/entries?${params.toString()}`;
}

/** Days in a month (month is 1–12). */
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
