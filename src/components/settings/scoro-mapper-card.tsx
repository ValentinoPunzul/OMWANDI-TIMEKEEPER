'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { useApiData, useApiMutation } from '@/hooks/use-api';
import { useToast } from '@/hooks/use-toast';
import { STANDARD_FIELDS, collectFieldPaths, fieldMapSchema, getScoroValue, type ScoroFieldMap } from '@/lib/scoro';
import type { WebhookLog } from '@/lib/schemas';

const UNMAPPED = '__none__';

function parsePayload(raw: string | undefined): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function sampleOf(payload: unknown, path: string): string {
  if (!path) return '';
  const v = getScoroValue(payload, path);
  return v === undefined || v === null || typeof v === 'object' ? '' : String(v);
}

function PathSelect({ value, paths, onChange, label }: { value: string; paths: string[]; onChange: (v: string) => void; label: string }) {
  return (
    <Select value={value || UNMAPPED} onValueChange={(v) => onChange(v === UNMAPPED ? '' : v)}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={UNMAPPED}>Not mapped</SelectItem>
        {paths.map((p) => (
          <SelectItem key={p} value={p}>
            {p}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ScoroMapperCard() {
  const { toast } = useToast();
  const mutate = useApiMutation();
  const mapQuery = useApiData<ScoroFieldMap>('/api/settings/scoro-field-map');
  const logsQuery = useApiData<WebhookLog[]>('/api/webhook-logs');
  const [map, setMap] = useState<ScoroFieldMap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (mapQuery.data) setMap(mapQuery.data);
  }, [mapQuery.data]);

  const samplePayload = useMemo(() => parsePayload(logsQuery.data?.[0]?.payload), [logsQuery.data]);
  const paths = useMemo(() => {
    const all = new Set<string>();
    (logsQuery.data ?? []).forEach((log) => collectFieldPaths(parsePayload(log.payload), '', all));
    return [...all].sort();
  }, [logsQuery.data]);

  if (mapQuery.isLoading || logsQuery.isLoading || (!map && !mapQuery.error)) return <FullPageSpinner label="Loading Scoro settings…" />;
  if (mapQuery.error || !map) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{mapQuery.error}</AlertDescription>
      </Alert>
    );
  }

  const webhookUrl = typeof window === 'undefined' ? '/webhook' : `${window.location.origin}/webhook`;
  const setStandard = (key: string, path: string) => setMap((m) => (m ? { ...m, standard: { ...m.standard, [key]: path } } : m));
  const setCustom = (idx: number, patch: Partial<ScoroFieldMap['custom'][number]>) =>
    setMap((m) => (m ? { ...m, custom: m.custom.map((c, i) => (i === idx ? { ...c, ...patch } : c)) } : m));

  async function save() {
    const cleaned = {
      standard: Object.fromEntries(Object.entries(map!.standard).filter(([, v]) => v)),
      custom: map!.custom,
    };
    const parsed = fieldMapSchema.safeParse(cleaned);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Check the mapping.');
    setSaving(true);
    setError(null);
    try {
      await mutate('/api/settings/scoro-field-map', 'PUT', parsed.data);
      await mapQuery.reload();
      toast({ title: 'Field mapping saved' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-6">
      <Alert>
        <AlertTitle>Webhook address</AlertTitle>
        <AlertDescription className="space-y-1">
          <p>
            In Scoro (Settings → Webhooks) register <code className="rounded bg-muted px-1">{webhookUrl}?token=YOUR_SECRET</code>
          </p>
          <p className="text-xs text-muted-foreground">
            YOUR_SECRET is the SCORO_WEBHOOK_SECRET value set in App Hosting. Calls without it are rejected.
          </p>
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Project field mapping</CardTitle>
          <CardDescription>
            Choose which Scoro field fills each project field. Unmapped fields use Scoro&apos;s standard names. Field choices come from received webhooks.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {paths.length === 0 && (
            <p className="text-sm text-muted-foreground">No webhook data yet. Trigger a project event in Scoro to list its fields.</p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-1/4">Timekeeper field</TableHead>
                <TableHead>Scoro field</TableHead>
                <TableHead className="w-1/4">Sample value</TableHead>
                <TableHead className="w-10"><span className="sr-only">Remove</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {STANDARD_FIELDS.map((f) => {
                const current = map.standard[f.key] ?? '';
                return (
                  <TableRow key={f.key}>
                    <TableCell>
                      <p className="font-medium">{f.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {f.key}
                        {f.defaultPath && !current ? ` · default ${f.defaultPath}` : ''}
                      </p>
                    </TableCell>
                    <TableCell>
                      <PathSelect label={`Scoro field for ${f.label}`} value={current} paths={paths} onChange={(v) => setStandard(f.key, v)} />
                    </TableCell>
                    <TableCell className="truncate text-sm text-muted-foreground">{sampleOf(samplePayload, current || f.defaultPath || '')}</TableCell>
                    <TableCell />
                  </TableRow>
                );
              })}
              {map.custom.map((cf, idx) => (
                <TableRow key={idx}>
                  <TableCell className="space-y-1">
                    <Input aria-label="Custom field label" placeholder="Label" value={cf.label} onChange={(e) => setCustom(idx, { label: e.target.value })} />
                    <Input aria-label="Custom field key" placeholder="key, e.g. c_vessel" className="h-8 text-xs" value={cf.key} onChange={(e) => setCustom(idx, { key: e.target.value })} />
                  </TableCell>
                  <TableCell>
                    <PathSelect label={`Scoro field for ${cf.label || 'custom field'}`} value={cf.scoroField} paths={paths} onChange={(v) => setCustom(idx, { scoroField: v })} />
                  </TableCell>
                  <TableCell className="truncate text-sm text-muted-foreground">{sampleOf(samplePayload, cf.scoroField)}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remove custom field"
                      onClick={() => setMap((m) => (m ? { ...m, custom: m.custom.filter((_, i) => i !== idx) } : m))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setMap((m) => (m ? { ...m, custom: [...m.custom, { label: '', key: '', scoroField: '' }] } : m))}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Add custom field
          </Button>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
            Save field mapping
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
