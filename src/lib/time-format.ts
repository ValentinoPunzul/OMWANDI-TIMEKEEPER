const pad = (n: number) => String(n).padStart(2, '0');

/** HH:MM:SS since `startIso`, as the old live timer showed. */
export function formatElapsed(startIso: string, nowMs: number = Date.now()): string {
  const seconds = Math.max(0, Math.floor((nowMs - new Date(startIso).getTime()) / 1000));
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
}

/** Fraction of an 8-hour shift elapsed, for the timer ring (0..1). */
export function shiftProgress(startIso: string, nowMs: number = Date.now()): number {
  const elapsed = (nowMs - new Date(startIso).getTime()) / 1000;
  return Math.min(Math.max(elapsed / (8 * 3600), 0), 1);
}

/** DD/MM/YYYY HH:MM in Namibian time. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Windhoek',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(iso))
    .replace(',', '');
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '??'
  );
}
