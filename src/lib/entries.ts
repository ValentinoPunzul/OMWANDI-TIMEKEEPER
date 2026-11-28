/** Maximum length of a single entry, matching the old classifier's cap. */
export const MAX_ENTRY_HOURS = 36;

/** Decimal hours between two ISO timestamps, capped and rounded to 4 dp like the old app. */
export function computeTotalHours(startIso: string, endIso: string): number {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  const hours = Math.min(ms / 3_600_000, MAX_ENTRY_HOURS);
  return Math.round(hours * 10_000) / 10_000;
}

export function isActiveEntry(entry: { start_time?: string | null; end_time?: string | null }): boolean {
  return !!entry.start_time && !entry.end_time;
}

/** Ensures end is after start; returns an error message or null. */
export function validateEntryTimes(startIso: string, endIso: string | null): string | null {
  if (!endIso) return null;
  if (new Date(endIso).getTime() <= new Date(startIso).getTime()) {
    return 'End time must be after start time.';
  }
  return null;
}
