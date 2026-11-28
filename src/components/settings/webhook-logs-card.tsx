'use client';

import { RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useApiData } from '@/hooks/use-api';
import { formatDateTime } from '@/lib/time-format';
import type { WebhookLog, WebhookOutcome } from '@/lib/schemas';

const OUTCOME_VARIANT: Record<WebhookOutcome, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  created: 'default',
  updated: 'secondary',
  skipped: 'outline',
  error: 'destructive',
};

function prettyJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function WebhookLogsCard() {
  const query = useApiData<WebhookLog[]>('/api/webhook-logs');
  const logs = query.data ?? [];

  return (
    <Card className="max-w-4xl">
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Webhook logs</CardTitle>
          <CardDescription>The last 20 calls from Scoro (the 50 most recent are kept).</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => query.reload()} disabled={query.isLoading}>
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {query.error && <p className="text-sm text-destructive">{query.error}</p>}
        {!query.isLoading && logs.length === 0 && <p className="text-sm text-muted-foreground">No webhooks received yet.</p>}
        {logs.map((log) => (
          <div key={log.id} className="rounded-md border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">{formatDateTime(log.received_at)}</span>
              <div className="flex items-center gap-2">
                {log.entity_type && <Badge variant="outline">{log.entity_type}</Badge>}
                <Badge variant={OUTCOME_VARIANT[log.outcome]}>{log.outcome}</Badge>
              </div>
            </div>
            <p className="mt-1 text-sm">{log.message}</p>
            <details className="mt-2">
              <summary className="cursor-pointer text-xs text-muted-foreground">
                {log.fields.length} fields · view raw payload
              </summary>
              <pre className="mt-2 max-h-80 overflow-auto rounded bg-muted p-3 text-xs">{prettyJson(log.payload)}</pre>
            </details>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
