'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, Loader2, Play, Square } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { ElapsedLabel } from '@/components/timer/timer-ring';
import { TimerPanel } from '@/components/timer/timer-panel';
import { useTimerActions } from '@/components/timer/use-timer-actions';
import { useApiData } from '@/hooks/use-api';
import { cn } from '@/lib/utils';
import { initials } from '@/lib/time-format';
import { timerTeamIds, type Viewer } from '@/lib/team';
import type { EntryPage, Project, TimeEntry } from '@/lib/schemas';
import type { TeamEmployee } from '@/lib/types';

interface Group {
  key: string;
  label: string;
  members: TeamEmployee[];
}

/** Groups the team by who they report to, with the viewer's own timer first. */
function groupTeam(team: TeamEmployee[], all: TeamEmployee[], viewerId: string | null): Group[] {
  const byId = new Map(all.map((e) => [e.id, e]));
  const groups = new Map<string, Group>();
  for (const emp of team) {
    const key = emp.id === viewerId ? '_me' : emp.reportsTo || '_other';
    if (!groups.has(key)) {
      const label = key === '_me' ? 'My timer' : byId.get(key)?.name ?? 'Other';
      groups.set(key, { key, label, members: [] });
    }
    groups.get(key)!.members.push(emp);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, members: [...g.members].sort((a, b) => a.name.localeCompare(b.name)) }))
    .sort((a, b) => (a.key === '_me' ? -1 : b.key === '_me' ? 1 : a.label.localeCompare(b.label)));
}

interface MemberRowProps {
  employee: TeamEmployee;
  active: TimeEntry | null;
  project: Project | undefined;
  onOpen: () => void;
  onStop: () => Promise<void>;
}

function MemberRow({ employee, active, project, onOpen, onStop }: MemberRowProps) {
  const [isStopping, setIsStopping] = useState(false);
  return (
    <Card className={cn('transition-colors', active && 'border-emerald-500/60 bg-emerald-50/40 dark:bg-emerald-950/20')}>
      <CardContent className="flex items-center gap-3 p-3">
        <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
            style={{ background: employee.color ?? '#1d4ed8' }}
            aria-hidden
          >
            {initials(employee.name)}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium">{employee.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{employee.designation}</span>
            {active && project && <span className="block truncate text-xs text-primary">{project.name}</span>}
          </span>
        </button>
        {active ? (
          <div className="flex items-center gap-2">
            <span className="text-sm">
              <ElapsedLabel startTime={active.start_time} />
            </span>
            <Button
              size="sm"
              variant="destructive"
              disabled={isStopping}
              aria-label={`Stop timer for ${employee.name}`}
              onClick={async () => {
                setIsStopping(true);
                await onStop();
                setIsStopping(false);
              }}
            >
              {isStopping ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
            </Button>
          </div>
        ) : (
          <Button size="sm" onClick={onOpen} aria-label={`Start timer for ${employee.name}`}>
            <Play className="mr-1 h-4 w-4" aria-hidden />
            Start
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/** Foreman / Team Leader view: run timers for the team and yourself. */
export function TeamTimers({ viewer, isLeaderView }: { viewer: Viewer; isLeaderView: boolean }) {
  const { projects, isLoading, error, activeFor, start, stop } = useTimerActions();
  const employees = useApiData<TeamEmployee[]>('/api/employees');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const all = useMemo(() => employees.data ?? [], [employees.data]);
  const team = useMemo(() => {
    const active = all.filter((e) => e.status !== 'Resigned');
    const ids = timerTeamIds(viewer, active);
    const byId = new Map(active.map((e) => [e.id, e]));
    return ids.map((id) => byId.get(id)).filter((e): e is TeamEmployee => !!e);
  }, [all, viewer]);
  const groups = useMemo(() => groupTeam(team, all, viewer.employeeId), [team, all, viewer.employeeId]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  if (isLoading || employees.isLoading) return <FullPageSpinner label="Loading team…" />;
  const loadError = error ?? employees.error;
  if (loadError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{loadError}</AlertDescription>
      </Alert>
    );
  }

  const selected = selectedId ? team.find((e) => e.id === selectedId) : null;
  if (selected) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
          Back to team
        </Button>
        <div className="flex items-center gap-3">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full font-semibold text-white"
            style={{ background: selected.color ?? '#1d4ed8' }}
            aria-hidden
          >
            {initials(selected.name)}
          </span>
          <div>
            <p className="font-medium">{selected.name}</p>
            <p className="text-sm text-muted-foreground">{selected.designation}</p>
          </div>
        </div>
        <TimerPanel
          activeEntry={activeFor(selected.id)}
          projects={projects}
          onStart={async (input) => {
            await start(selected.id, input, selected.name);
            setSelectedId(null);
          }}
          onStop={async (entry) => {
            await stop(entry, selected.name);
            setSelectedId(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isLeaderView ? 'Team timers: all members' : 'Team timers'}
      </h1>
      {groups.map((group) => (
        <section key={group.key} className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group.label}</h2>
          <div className="grid gap-2 lg:grid-cols-2">
            {group.members.map((emp) => {
              const active = activeFor(emp.id);
              return (
                <MemberRow
                  key={emp.id}
                  employee={emp}
                  active={active}
                  project={active ? projectById.get(active.project_id) : undefined}
                  onOpen={() => setSelectedId(emp.id)}
                  onStop={() => (active ? stop(active, emp.name) : Promise.resolve())}
                />
              );
            })}
          </div>
        </section>
      ))}
      {team.length <= 1 && (
        <p className="text-sm text-muted-foreground">
          No team members found. Team membership comes from &quot;Reports to&quot; in QMS.
        </p>
      )}
    </div>
  );
}
