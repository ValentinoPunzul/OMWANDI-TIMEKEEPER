'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { TimerPanel } from '@/components/timer/timer-panel';
import { useTimerActions } from '@/components/timer/use-timer-actions';
import type { Employee } from '@/lib/types';

/** Live Timer for the signed-in person. */
export function MyTimer({ employee }: { employee: Employee }) {
  const { projects, isLoading, error, activeFor, start, stop } = useTimerActions();

  if (isLoading) return <FullPageSpinner label="Loading timer…" />;
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <TimerPanel
      activeEntry={activeFor(employee.id)}
      projects={projects}
      onStart={(input) => start(employee.id, input)}
      onStop={(entry) => stop(entry)}
    />
  );
}
