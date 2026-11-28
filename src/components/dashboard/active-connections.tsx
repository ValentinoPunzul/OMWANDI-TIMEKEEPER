'use client';

import { useMemo } from 'react';
import { Square } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ElapsedLabel } from '@/components/timer/timer-ring';
import { useApiData, useApiMutation } from '@/hooks/use-api';
import { useToast } from '@/hooks/use-toast';
import { formatTime } from '@/lib/reports';
import { formatHours } from '@/lib/timeRules';
import type { EntryPage, HydratedEntry, TimeEntry } from '@/lib/schemas';

const REFRESH_MS = 30_000;

/** Everyone clocked in right now, grouped by project (old "Active Connections"). */
export function ActiveConnections() {
  const { toast } = useToast();
  const mutate = useApiMutation();
  const active = useApiData<EntryPage>('/api/entries?active=true', REFRESH_MS);

  const groups = useMemo(() => {
    const byProject = new Map<string, HydratedEntry[]>();
    for (const e of active.data?.entries ?? []) {
      byProject.set(e.project_name, [...(byProject.get(e.project_name) ?? []), e]);
    }
    return [...byProject.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [active.data]);

  async function stop(entry: HydratedEntry) {
    try {
      const stopped = await mutate<TimeEntry>(`/api/entries/${entry.id}/stop`, 'POST', {});
      toast({ title: `Logged ${formatHours(stopped.total_hours)} for ${entry.employee_name}` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Could not stop the timer', description: err instanceof Error ? err.message : undefined });
    } finally {
      await active.reload();
    }
  }

  if (active.error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{active.error}</AlertDescription>
      </Alert>
    );
  }
  if (!active.isLoading && groups.length === 0) {
    return <p className="py-8 text-center text-muted-foreground">Nobody is clocked in right now.</p>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {groups.map(([project, entries]) => (
        <Card key={project}>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base">{project}</CardTitle>
            <Badge variant="secondary">{entries.length}</Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            {entries.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate font-medium">{e.employee_name}</div>
                  <div className="text-xs text-muted-foreground">
                    Since {formatTime(e.start_time)}
                    {e.task ? ` · ${e.task}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ElapsedLabel startTime={e.start_time} />
                  <ConfirmDialog
                    trigger={
                      <Button variant="destructive" size="icon" className="h-8 w-8" aria-label={`Stop timer for ${e.employee_name}`}>
                        <Square className="h-3.5 w-3.5" />
                      </Button>
                    }
                    title={`Stop ${e.employee_name}'s timer?`}
                    description={`Running on ${project} since ${formatTime(e.start_time)}.`}
                    confirmLabel="Stop timer"
                    onConfirm={() => stop(e)}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
