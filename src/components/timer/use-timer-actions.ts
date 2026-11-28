'use client';

import { useCallback } from 'react';
import { useApiData, useApiMutation } from '@/hooks/use-api';
import { useToast } from '@/hooks/use-toast';
import { formatHours } from '@/lib/timeRules';
import type { EntryPage, Project, TimeEntry } from '@/lib/schemas';

/** Running timers refresh every 30s so changes made by others show up. */
const ACTIVE_REFRESH_MS = 30_000;

export interface StartInput {
  projectId: string;
  task: string;
  description: string;
}

/** Projects, running timers, and start/stop actions with user feedback. */
export function useTimerActions() {
  const { toast } = useToast();
  const mutate = useApiMutation();
  const projects = useApiData<Project[]>('/api/projects');
  const active = useApiData<EntryPage>('/api/entries?active=true', ACTIVE_REFRESH_MS);

  const activeFor = useCallback(
    (employeeId: string) => active.data?.entries.find((e) => e.employee_id === employeeId) ?? null,
    [active.data],
  );

  const start = useCallback(
    async (employeeId: string, input: StartInput, employeeName?: string) => {
      await mutate<TimeEntry>('/api/entries', 'POST', {
        employee_id: employeeId,
        project_id: input.projectId,
        task: input.task,
        description: input.description,
      });
      await active.reload();
      toast({ title: employeeName ? `Timer started for ${employeeName}` : 'Timer started' });
    },
    [mutate, active, toast],
  );

  const stop = useCallback(
    async (entry: TimeEntry, employeeName?: string) => {
      try {
        const stopped = await mutate<TimeEntry>(`/api/entries/${entry.id}/stop`, 'POST', {});
        await active.reload();
        toast({
          title: `Logged ${formatHours(stopped.total_hours)}${employeeName ? ` for ${employeeName}` : ''}`,
        });
      } catch (err) {
        await active.reload();
        toast({
          variant: 'destructive',
          title: 'Could not stop the timer',
          description: err instanceof Error ? err.message : undefined,
        });
      }
    },
    [mutate, active, toast],
  );

  return {
    projects: projects.data ?? [],
    isLoading: projects.isLoading || active.isLoading,
    error: projects.error ?? active.error,
    activeFor,
    start,
    stop,
  };
}
