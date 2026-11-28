import { MAX_ENTRY_HOURS } from '@/lib/entries';
import { DEFAULT_TIME_RULES, type RateBucket, type TimeRules } from '@/lib/schemas';

/**
 * OMWANDI works on Namibian time (CAT, UTC+2, no daylight saving). The old app
 * used the browser's clock, which is the same for staff in Namibia; fixing the
 * zone keeps results identical on the server and on any device.
 */
export const APP_TIME_ZONE = 'Africa/Windhoek';

export interface Classification {
  normal: number;
  overtime: number;
  double: number;
  /** Unpaid tea / lunch time inside the entry. */
  brk: number;
}

type Bucket = RateBucket | 'brk';

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Wall-clock time in `timeZone` encoded as a UTC Date, so getUTC* reads local
 * parts. Seconds are kept so minute stepping matches the old per-minute loop.
 */
function toWallClock(instant: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')));
}

function bucketFor(wall: Date, rules: TimeRules, holidays: ReadonlySet<string>): Bucket {
  const day = wall.getUTCDay(); // 0 Sun … 6 Sat
  const minuteOfDay = wall.getUTCHours() * 60 + wall.getUTCMinutes();
  const date = `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(wall.getUTCDate())}`;

  if (holidays.has(date)) return rules.holidayRate;
  if (day === 0) return rules.sundayRate;
  if (day === 6) return rules.saturdayRate;

  const isFriday = day === 5;
  const dayEnd = toMinutes(isFriday ? rules.fridayEnd : rules.normalEnd);
  const inTea = minuteOfDay >= toMinutes(rules.teaStart) && minuteOfDay < toMinutes(rules.teaEnd);
  // Friday has no lunch break.
  const inLunch =
    !isFriday && minuteOfDay >= toMinutes(rules.lunchStart) && minuteOfDay < toMinutes(rules.lunchEnd);

  if (inTea || inLunch) return 'brk';
  if (minuteOfDay >= toMinutes(rules.normalStart) && minuteOfDay < dayEnd) return 'normal';
  return rules.afterHoursRate;
}

/**
 * Splits a finished entry minute by minute into Normal / Overtime / Double / Break
 * decimal hours. Ported unchanged from the old app's classifyEntry: public
 * holidays and Sundays use their rates, Saturday its rate, weekdays are normal
 * inside working hours (minus tea and lunch) and after-hours rate outside them.
 * Entries are capped at 36 hours.
 */
export function classifyEntry(
  entry: { start_time?: string | null; end_time?: string | null },
  rules: TimeRules = DEFAULT_TIME_RULES,
  holidays: ReadonlySet<string> = new Set(),
  timeZone: string = APP_TIME_ZONE,
): Classification {
  const result: Classification = { normal: 0, overtime: 0, double: 0, brk: 0 };
  if (!entry.start_time || !entry.end_time) return result;

  const start = new Date(entry.start_time);
  const end = new Date(entry.end_time);
  if (!(end.getTime() > start.getTime())) return result;

  const totalMinutes = Math.min(Math.round((end.getTime() - start.getTime()) / 60_000), MAX_ENTRY_HOURS * 60);
  const minutes = { normal: 0, overtime: 0, double: 0, brk: 0 };
  let wall = toWallClock(start, timeZone);
  for (let i = 0; i < totalMinutes; i++) {
    minutes[bucketFor(wall, rules, holidays)]++;
    wall = new Date(wall.getTime() + 60_000);
  }

  result.normal = minutes.normal / 60;
  result.overtime = minutes.overtime / 60;
  result.double = minutes.double / 60;
  result.brk = minutes.brk / 60;
  return result;
}

/** Paid hours (everything except breaks). */
export const paidHours = (c: Classification) => c.normal + c.overtime + c.double;

/** Weighted hours using the rate multipliers, e.g. for cost estimates. */
export const weightedHours = (c: Classification, rules: TimeRules) =>
  c.normal * rules.rateNormal + c.overtime * rules.rateOvertime + c.double * rules.rateDouble;

/** Formats decimal hours as HH:MM, as the old timesheets did. */
export function formatHours(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  return `${pad(Math.floor(totalMinutes / 60))}:${pad(totalMinutes % 60)}`;
}
