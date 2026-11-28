'use client';

import { useState } from 'react';
import { Loader2, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { TimerRing } from '@/components/timer/timer-ring';
import { StartTimerForm } from '@/components/timer/start-timer-form';
import { projectLabel } from '@/lib/projects';
import type { Project, TimeEntry } from '@/lib/schemas';

interface TimerPanelProps {
  activeEntry: TimeEntry | null;
  projects: Project[];
  onStart: (input: { projectId: string; task: string; description: string }) => Promise<void>;
  onStop: (entry: TimeEntry) => Promise<void>;
}

/** The big timer for one person: ring + either the start form or the running entry. */
export function TimerPanel({ activeEntry, projects, onStart, onStop }: TimerPanelProps) {
  const [isStopping, setIsStopping] = useState(false);
  const project = activeEntry ? projects.find((p) => p.id === activeEntry.project_id) : null;

  async function handleStop() {
    if (!activeEntry) return;
    setIsStopping(true);
    try {
      await onStop(activeEntry);
    } finally {
      setIsStopping(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <TimerRing startTime={activeEntry?.start_time ?? null} />
      <Card>
        <CardContent className="pt-6">
          {activeEntry ? (
            <div className="space-y-4 text-center">
              <div
                className="rounded-md border-l-4 bg-muted/50 px-4 py-3 text-left font-medium"
                style={{ borderLeftColor: project?.color ?? '#1d4ed8' }}
              >
                {project ? projectLabel(project) : 'Unknown project'}
                {activeEntry.description && (
                  <p className="mt-1 text-sm font-normal text-muted-foreground">{activeEntry.description}</p>
                )}
              </div>
              <Button variant="destructive" size="lg" className="w-full" onClick={handleStop} disabled={isStopping}>
                {isStopping ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Square className="mr-2 h-4 w-4" aria-hidden />}
                Stop &amp; save
              </Button>
            </div>
          ) : (
            <StartTimerForm projects={projects} onStart={onStart} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
