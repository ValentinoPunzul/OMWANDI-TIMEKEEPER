'use client';

import { useNow } from '@/hooks/use-now';
import { formatElapsed, shiftProgress } from '@/lib/time-format';

const RADIUS = 88;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Live clock with a ring that fills over an 8-hour shift. */
export function TimerRing({ startTime }: { startTime: string | null }) {
  const now = useNow();
  const progress = startTime ? shiftProgress(startTime, now) : 0;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[260px]">
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="100" cy="100" r={RADIUS} fill="none" strokeWidth="10" className="stroke-muted" />
        <circle
          cx="100"
          cy="100"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-4xl font-semibold tabular-nums" role="timer" aria-live="off">
          {startTime ? formatElapsed(startTime, now) : '00:00:00'}
        </span>
        <span className="mt-1 text-xs font-medium tracking-widest text-muted-foreground">
          {startTime ? 'RUNNING' : 'READY'}
        </span>
      </div>
    </div>
  );
}

/** Small ticking HH:MM:SS label for list rows. */
export function ElapsedLabel({ startTime }: { startTime: string }) {
  const now = useNow();
  return <span className="font-mono tabular-nums">{formatElapsed(startTime, now)}</span>;
}
