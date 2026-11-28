'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFetchAllEntries, useReportData } from '@/hooks/use-report-data';
import { dailySummary, daysInMonth, namibianDate, namibianDayRange } from '@/lib/reports';
import { formatHours } from '@/lib/timeRules';
import type { HydratedEntry } from '@/lib/schemas';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const YEARS_BACK = 2;
const pad = (n: number) => String(n).padStart(2, '0');

function NumberSelect({ label, value, options, onChange }: { label: string; value: number; options: { value: number; label: string }[]; onChange: (v: number) => void }) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger className="w-auto min-w-24" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={String(o.value)}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Hours per employee for one day, Normal / OT / DT plus NPT (old "Previous Day"). */
export function DayReport() {
  const report = useReportData();
  const fetchAll = useFetchAllEntries();
  const [yesterday] = useState(() => namibianDate(-1));
  const [year, setYear] = useState(() => Number(yesterday.slice(0, 4)));
  const [month, setMonth] = useState(() => Number(yesterday.slice(5, 7)));
  const [day, setDay] = useState(() => Number(yesterday.slice(8, 10)));
  const [entries, setEntries] = useState<HydratedEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const maxDay = daysInMonth(year, month);
  const safeDay = Math.min(day, maxDay);
  const ymd = `${year}-${pad(month)}-${pad(safeDay)}`;

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    const { from, to } = namibianDayRange(ymd);
    fetchAll((limit, cursor) => {
      const params = new URLSearchParams({ from, to, limit: String(limit) });
      if (cursor) params.set('cursor', cursor);
      return `/api/entries?${params.toString()}`;
    })
      .then((result) => {
        if (cancelled) return;
        setEntries(result.entries);
        setError(null);
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Failed to load the day.'))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [ymd, fetchAll]);

  const summary = useMemo(
    () => dailySummary(entries, report.projects, report.rules, report.holidays),
    [entries, report.projects, report.rules, report.holidays],
  );

  const thisYear = Number(namibianDate().slice(0, 4));
  const yearOptions = Array.from({ length: YEARS_BACK + 1 }, (_, i) => ({ value: thisYear - i, label: String(thisYear - i) }));
  const dayOptions = Array.from({ length: maxDay }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
  const monthOptions = MONTHS.map((m, i) => ({ value: i + 1, label: m }));
  const loading = isLoading || report.isLoading;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <NumberSelect label="Day" value={safeDay} options={dayOptions} onChange={setDay} />
        <NumberSelect label="Month" value={month} options={monthOptions} onChange={setMonth} />
        <NumberSelect label="Year" value={year} options={yearOptions} onChange={setYear} />
        {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      {(error || report.error) && (
        <Alert variant="destructive">
          <AlertDescription>{error ?? report.error}</AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead className="text-right">Normal</TableHead>
              <TableHead className="text-right">OT</TableHead>
              <TableHead className="text-right">DT</TableHead>
              <TableHead className="text-right">NPT</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.rows.map((r) => (
              <TableRow key={r.employee_id}>
                <TableCell>{r.name}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(r.normal)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(r.overtime)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(r.double)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums text-amber-600">{formatHours(r.npt)}</TableCell>
                <TableCell className="text-right font-mono font-medium tabular-nums">{formatHours(r.total)}</TableCell>
              </TableRow>
            ))}
            {!loading && summary.rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No finished time entries on this day.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          {summary.rows.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell>Total</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(summary.totals.normal)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(summary.totals.overtime)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(summary.totals.double)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(summary.totals.npt)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(summary.totals.total)}</TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>
    </div>
  );
}
