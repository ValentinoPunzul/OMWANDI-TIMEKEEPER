'use client';

import { Card, CardContent } from '@/components/ui/card';
import { useNow } from '@/hooks/use-now';
import { APP_TIME_ZONE } from '@/lib/timeRules';

const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: APP_TIME_ZONE, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const dateFmt = new Intl.DateTimeFormat('en-GB', { timeZone: APP_TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Live Namibian time, whatever the viewer's device clock zone. */
export function ClockCard() {
  const now = useNow();
  return (
    <Card>
      <CardContent className="flex flex-wrap items-baseline justify-between gap-2 p-5">
        <span className="font-mono text-4xl font-semibold tabular-nums">{timeFmt.format(now)}</span>
        <span className="text-muted-foreground">{dateFmt.format(now)}</span>
      </CardContent>
    </Card>
  );
}
