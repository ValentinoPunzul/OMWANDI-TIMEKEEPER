'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FilterSelect } from '@/components/filter-select';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { ProjectDialog } from '@/components/projects/project-dialog';
import { useApiData, useApiMutation } from '@/hooks/use-api';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { formatHours } from '@/lib/timeRules';
import {
  EMPTY_PROJECT_FILTERS,
  budgetLevel,
  distinctValues,
  filterProjects,
  projectStatus,
  sortProjects,
  type BudgetLevel,
  type ProjectFilters,
  type ProjectSortKey,
} from '@/lib/project-list';
import type { HoursSummary } from '@/lib/schemas';
import type { Project, ProjectInput } from '@/lib/schemas';

const BUDGET_CLASS: Record<BudgetLevel, string> = {
  open: '',
  none: '',
  ok: 'text-emerald-600',
  warning: 'text-amber-600',
  over: 'text-destructive font-semibold',
};

const COLUMNS: { key: ProjectSortKey | null; label: string; className?: string }[] = [
  { key: 'proj_no', label: 'No.' },
  { key: 'name', label: 'Project' },
  { key: 'client', label: 'Client' },
  { key: null, label: 'Vessel' },
  { key: null, label: 'Foreman' },
  { key: 'status', label: 'Status' },
  { key: 'logged', label: 'Logged', className: 'text-right' },
  { key: 'budget', label: 'Budget', className: 'text-right' },
];

export function ProjectsView({ canEdit }: { canEdit: boolean }) {
  const { toast } = useToast();
  const mutate = useApiMutation();
  const projectsQuery = useApiData<Project[]>('/api/projects');
  const hoursQuery = useApiData<HoursSummary>('/api/stats/hours');
  const [filters, setFilters] = useState<ProjectFilters>(EMPTY_PROJECT_FILTERS);
  const [sort, setSort] = useState<{ key: ProjectSortKey; dir: 'asc' | 'desc' }>({ key: 'proj_no', dir: 'asc' });
  const [editing, setEditing] = useState<Project | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const logged = useMemo(() => hoursQuery.data?.byProject ?? {}, [hoursQuery.data]);
  const visible = useMemo(
    () => sortProjects(filterProjects(projects, filters), sort.key, sort.dir, logged),
    [projects, filters, sort, logged],
  );
  const options = useMemo(
    () => ({
      status: distinctValues(projects, projectStatus),
      client: distinctValues(projects, (p) => p.client),
      vessel: distinctValues(projects, (p) => p.vessel_name),
      foreman: distinctValues(projects, (p) => p.project_foreman),
    }),
    [projects],
  );

  if (projectsQuery.isLoading) return <FullPageSpinner label="Loading projects…" />;
  if (projectsQuery.error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{projectsQuery.error}</AlertDescription>
      </Alert>
    );
  }

  const setFilter = (key: keyof ProjectFilters) => (value: string) => setFilters((f) => ({ ...f, [key]: value }));
  const hasFilters = Object.values(filters).some(Boolean);
  const totalLogged = visible.reduce((sum, p) => sum + (logged[p.id] ?? 0), 0);

  function toggleSort(key: ProjectSortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  }

  async function save(input: ProjectInput) {
    if (editing) await mutate(`/api/projects/${editing.id}`, 'PUT', input);
    else await mutate('/api/projects', 'POST', input);
    await projectsQuery.reload();
    toast({ title: editing ? 'Project updated' : 'Project created' });
  }

  async function remove(project: Project) {
    try {
      await mutate(`/api/projects/${project.id}`, 'DELETE');
      await projectsQuery.reload();
      toast({ title: 'Project deleted', description: 'Its logged time entries are kept.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: err instanceof Error ? err.message : undefined });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        {canEdit && (
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            New project
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          className="min-w-[200px] flex-[2]"
          placeholder="Search number, name or client…"
          value={filters.search}
          onChange={(e) => setFilter('search')(e.target.value)}
          aria-label="Search projects"
        />
        <FilterSelect className="min-w-[140px] flex-1" label="Statuses" value={filters.status} options={options.status} onChange={setFilter('status')} />
        <FilterSelect className="min-w-[140px] flex-1" label="Clients" value={filters.client} options={options.client} onChange={setFilter('client')} />
        <FilterSelect className="min-w-[140px] flex-1" label="Vessels" value={filters.vessel} options={options.vessel} onChange={setFilter('vessel')} />
        <FilterSelect className="min-w-[140px] flex-1" label="Foremen" value={filters.foreman} options={options.foreman} onChange={setFilter('foreman')} />
        {hasFilters && (
          <Button variant="outline" onClick={() => setFilters(EMPTY_PROJECT_FILTERS)}>
            Clear
          </Button>
        )}
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              {COLUMNS.map(({ key, label, className }) => (
                <TableHead key={label} className={className} aria-sort={key && sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {key ? (
                    <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => toggleSort(key)}>
                      {label}
                      {sort.key === key && (sort.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </button>
                  ) : (
                    label
                  )}
                </TableHead>
              ))}
              {canEdit && <TableHead className="w-24"><span className="sr-only">Actions</span></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={COLUMNS.length + 1} className="py-10 text-center text-muted-foreground">
                  {projects.length ? 'No projects match your filters.' : 'No projects yet.'}
                </TableCell>
              </TableRow>
            )}
            {visible.map((p) => {
              const hours = logged[p.id] ?? 0;
              const level = budgetLevel(p, hours);
              const status = projectStatus(p);
              return (
                <TableRow key={p.id}>
                  <TableCell className="whitespace-nowrap font-semibold">
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: p.color ?? '#1d4ed8' }} aria-hidden />
                    {p.proj_no}
                  </TableCell>
                  <TableCell className="min-w-[180px]">{p.name}</TableCell>
                  <TableCell>{p.client}</TableCell>
                  <TableCell>{p.vessel_name || '—'}</TableCell>
                  <TableCell>{p.project_foreman || '—'}</TableCell>
                  <TableCell>{status ? <Badge variant="secondary">{status}</Badge> : '—'}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{formatHours(hours)}</TableCell>
                  <TableCell className={cn('text-right font-mono tabular-nums', BUDGET_CLASS[level])}>
                    {level === 'open' ? <Badge variant="outline">Open</Badge> : level === 'none' ? '—' : formatHours(p.budget_hours ?? 0)}
                  </TableCell>
                  {canEdit && (
                    <TableCell className="whitespace-nowrap text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${p.name}`}
                        onClick={() => {
                          setEditing(p);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <ConfirmDialog
                        title={`Delete ${p.name}?`}
                        description="The project is removed. Time already logged against it is kept for reporting."
                        onConfirm={() => remove(p)}
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`Delete ${p.name}`}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        }
                      />
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
          {visible.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={6} className="text-right font-medium">
                  Total logged
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(totalLogged)}</TableCell>
                <TableCell colSpan={canEdit ? 2 : 1} />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>

      {canEdit && <ProjectDialog open={dialogOpen} project={editing} onOpenChange={setDialogOpen} onSave={save} />}
    </div>
  );
}
