'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { IdSelect } from '@/components/id-select';
import { EntryDialog } from '@/components/timesheets/entry-dialog';
import { useTimesheet } from '@/components/timesheets/use-timesheet';
import { useApiData, useApiMutation } from '@/hooks/use-api';
import { useFetchAllEntries, useReportData } from '@/hooks/use-report-data';
import { useToast } from '@/hooks/use-toast';
import { projectLabel } from '@/lib/projects';
import { entriesPath, formatDate, formatTime, namibianDate, timesheetCsv, type EntryFilters } from '@/lib/reports';
import { classifyEntry, formatHours, type Classification } from '@/lib/timeRules';
import type { HydratedEntry, UpdateEntryInput } from '@/lib/schemas';
import type { TeamEmployee } from '@/lib/types';

type SortKey = 'date' | 'employee' | 'project' | 'total';

interface Row {
  entry: HydratedEntry;
  hours: Classification;
}

const SORTERS: Record<SortKey, (a: Row, b: Row) => number> = {
  date: (a, b) => a.entry.start_time.localeCompare(b.entry.start_time),
  employee: (a, b) => a.entry.employee_name.localeCompare(b.entry.employee_name),
  project: (a, b) => a.entry.project_name.localeCompare(b.entry.project_name),
  total: (a, b) => a.entry.total_hours - b.entry.total_hours,
};

function downloadCsv(csv: string, filename: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  link.click();
  URL.revokeObjectURL(url);
}

export function TimesheetsView({ canEdit }: { canEdit: boolean }) {
  const { toast } = useToast();
  const mutate = useApiMutation();
  const fetchAll = useFetchAllEntries();
  const report = useReportData();
  const employees = useApiData<TeamEmployee[]>('/api/employees');
  const [filters, setFilters] = useState<EntryFilters>({});
  const sheet = useTimesheet(filters);
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'date', dir: 'desc' });
  const [editing, setEditing] = useState<HydratedEntry | null>(null);
  const [exporting, setExporting] = useState(false);

  const rows = useMemo(() => {
    const classified = sheet.entries.map((entry) => ({ entry, hours: classifyEntry(entry, report.rules, report.holidays) }));
    const sorter = SORTERS[sort.key];
    return classified.sort((a, b) => (sort.dir === 'asc' ? sorter(a, b) : sorter(b, a)));
  }, [sheet.entries, report.rules, report.holidays, sort]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (t, r) => ({
          normal: t.normal + r.hours.normal,
          overtime: t.overtime + r.hours.overtime,
          double: t.double + r.hours.double,
          total: t.total + r.entry.total_hours,
        }),
        { normal: 0, overtime: 0, double: 0, total: 0 },
      ),
    [rows],
  );

  const projectOptions = useMemo(() => report.projects.map((p) => ({ id: p.id, label: projectLabel(p) })), [report.projects]);
  const employeeOptions = useMemo(
    () =>
      (employees.data ?? [])
        .map((e) => ({ id: e.id, label: e.name }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [employees.data],
  );

  const setFilter = (key: keyof EntryFilters, value: string) => setFilters((f) => ({ ...f, [key]: value || undefined }));
  const hasFilters = Object.values(filters).some(Boolean);

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'date' ? 'desc' : 'asc' }));
  }

  async function handleExport() {
    setExporting(true);
    try {
      const { entries, truncated } = await fetchAll((limit, cursor) => entriesPath(filters, limit, cursor));
      const finished = entries.filter((e) => e.end_time);
      downloadCsv(timesheetCsv(finished, report.projects, report.rules, report.holidays), `timesheets-${namibianDate()}.csv`);
      toast({
        title: `Exported ${finished.length} entries`,
        description: truncated ? 'The export hit its size limit. Narrow the dates to get everything.' : undefined,
      });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Export failed', description: err instanceof Error ? err.message : undefined });
    } finally {
      setExporting(false);
    }
  }

  async function handleSave(id: string, input: UpdateEntryInput) {
    await mutate(`/api/entries/${id}`, 'PUT', input);
    toast({ title: 'Entry updated' });
    await sheet.reload();
  }

  async function handleDelete(entry: HydratedEntry) {
    try {
      await mutate(`/api/entries/${entry.id}`, 'DELETE');
      toast({ title: 'Entry deleted' });
      await sheet.reload();
    } catch (err) {
      toast({ variant: 'destructive', title: 'Could not delete', description: err instanceof Error ? err.message : undefined });
    }
  }

  if (report.isLoading) return <FullPageSpinner />;

  const SortHead = ({ k, label, className }: { k: SortKey; label: string; className?: string }) => (
    <TableHead className={className}>
      <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => toggleSort(k)}>
        {label}
        {sort.key === k && (sort.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </TableHead>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Timesheets</h1>
        <Button onClick={handleExport} disabled={exporting || rows.length === 0}>
          {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Export to Excel
        </Button>
      </div>

      <div className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto_auto] lg:items-end">
        <div className="space-y-1">
          <Label>Project</Label>
          <IdSelect label="Projects" value={filters.projectId ?? ''} options={projectOptions} onChange={(v) => setFilter('projectId', v)} />
        </div>
        <div className="space-y-1">
          <Label>Employee</Label>
          <IdSelect label="Employees" value={filters.employeeId ?? ''} options={employeeOptions} onChange={(v) => setFilter('employeeId', v)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ts-from">From</Label>
          <Input id="ts-from" type="date" value={filters.fromDate ?? ''} onChange={(e) => setFilter('fromDate', e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ts-to">To</Label>
          <Input id="ts-to" type="date" value={filters.toDate ?? ''} onChange={(e) => setFilter('toDate', e.target.value)} />
        </div>
        <Button variant="ghost" onClick={() => setFilters({})} disabled={!hasFilters}>
          <X className="mr-1 h-4 w-4" /> Clear
        </Button>
      </div>

      {(sheet.error || report.error) && (
        <Alert variant="destructive">
          <AlertDescription>{sheet.error ?? report.error}</AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <SortHead k="date" label="Date" />
              <SortHead k="employee" label="Employee" />
              <TableHead>Started by</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>End</TableHead>
              <SortHead k="project" label="Project" />
              <TableHead className="text-right">Normal</TableHead>
              <TableHead className="text-right">OT</TableHead>
              <TableHead className="text-right">DT</TableHead>
              <SortHead k="total" label="Total" className="text-right" />
              {canEdit && <TableHead className="w-20" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ entry, hours }) => (
              <TableRow key={entry.id}>
                <TableCell className="whitespace-nowrap">{formatDate(entry.start_time)}</TableCell>
                <TableCell>{entry.employee_name}</TableCell>
                <TableCell className="text-muted-foreground">{entry.started_by_name ?? ''}</TableCell>
                <TableCell className="font-mono tabular-nums">{formatTime(entry.start_time)}</TableCell>
                <TableCell className="font-mono tabular-nums">{formatTime(entry.end_time)}</TableCell>
                <TableCell>
                  <div>{entry.project_name}</div>
                  {entry.task && <div className="text-xs text-muted-foreground">{entry.task}</div>}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(hours.normal)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(hours.overtime)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(hours.double)}</TableCell>
                <TableCell className="text-right font-mono font-medium tabular-nums">{formatHours(entry.total_hours)}</TableCell>
                {canEdit && (
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" aria-label="Edit entry" onClick={() => setEditing(entry)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <ConfirmDialog
                        trigger={
                          <Button variant="ghost" size="icon" aria-label="Delete entry">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        }
                        title="Delete this entry?"
                        description={`${entry.employee_name}, ${formatDate(entry.start_time)}, ${formatHours(entry.total_hours)}. This cannot be undone.`}
                        onConfirm={() => handleDelete(entry)}
                      />
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {!sheet.isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={canEdit ? 11 : 10} className="py-8 text-center text-muted-foreground">
                  No time entries match these filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          {rows.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={6}>Total ({rows.length} entries loaded)</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(totals.normal)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(totals.overtime)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(totals.double)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(totals.total)}</TableCell>
                {canEdit && <TableCell />}
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>

      <div className="flex justify-center">
        {sheet.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          sheet.hasMore && (
            <Button variant="outline" onClick={sheet.loadMore}>
              Load more
            </Button>
          )
        )}
      </div>

      {canEdit && <EntryDialog entry={editing} projects={report.projects} onOpenChange={(open) => !open && setEditing(null)} onSave={handleSave} />}
    </div>
  );
}
