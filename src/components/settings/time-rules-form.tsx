'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { useApiData, useApiMutation } from '@/hooks/use-api';
import { useToast } from '@/hooks/use-toast';
import { timeRulesSchema, type RateBucket, type TimeRules } from '@/lib/schemas';

const TIME_FIELDS: { key: keyof TimeRules; label: string }[] = [
  { key: 'normalStart', label: 'Normal start' },
  { key: 'normalEnd', label: 'Mon–Thu end' },
  { key: 'fridayEnd', label: 'Friday end' },
  { key: 'teaStart', label: 'Tea start' },
  { key: 'teaEnd', label: 'Tea end' },
  { key: 'lunchStart', label: 'Lunch start' },
  { key: 'lunchEnd', label: 'Lunch end' },
];

const RATE_FIELDS: { key: keyof TimeRules; label: string }[] = [
  { key: 'afterHoursRate', label: 'Weekday after hours' },
  { key: 'saturdayRate', label: 'Saturday' },
  { key: 'sundayRate', label: 'Sunday' },
  { key: 'holidayRate', label: 'Public holiday' },
];

const BUCKET_LABEL: Record<RateBucket, string> = { normal: 'Normal time', overtime: 'Overtime', double: 'Double time' };

export function TimeRulesForm() {
  const { toast } = useToast();
  const mutate = useApiMutation();
  const query = useApiData<TimeRules>('/api/settings/time-rules');
  const [rules, setRules] = useState<TimeRules | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (query.data) setRules(query.data);
  }, [query.data]);

  if (query.isLoading || (!rules && !query.error)) return <FullPageSpinner label="Loading time rules…" />;
  if (query.error || !rules) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{query.error}</AlertDescription>
      </Alert>
    );
  }

  const set = (key: keyof TimeRules, value: string | number) => setRules((r) => (r ? { ...r, [key]: value } : r));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = timeRulesSchema.safeParse(rules);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Check the values.');
    setSaving(true);
    setError(null);
    try {
      await mutate('/api/settings/time-rules', 'PUT', parsed.data);
      await query.reload();
      toast({ title: 'Time rules saved' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Working hours</CardTitle>
          <CardDescription>
            Tea and lunch are unpaid breaks. Friday has no lunch break. Times are Namibian time.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {TIME_FIELDS.map(({ key, label }) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={`tr-${key}`}>{label}</Label>
              <Input id={`tr-${key}`} type="time" value={String(rules[key])} onChange={(e) => set(key, e.target.value)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Rates</CardTitle>
          <CardDescription>How time outside normal hours is paid.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {RATE_FIELDS.map(({ key, label }) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={`tr-${key}`}>{label}</Label>
              <Select value={String(rules[key])} onValueChange={(v) => set(key, v)}>
                <SelectTrigger id={`tr-${key}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(BUCKET_LABEL) as RateBucket[]).map((b) => (
                    <SelectItem key={b} value={b}>
                      {BUCKET_LABEL[b]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          <div className="space-y-2">
            <Label htmlFor="tr-ot">Overtime multiplier</Label>
            <Input id="tr-ot" type="number" step="0.1" min={0} value={rules.rateOvertime} onChange={(e) => set('rateOvertime', Number(e.target.value))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tr-dt">Double time multiplier</Label>
            <Input id="tr-dt" type="number" step="0.1" min={0} value={rules.rateDouble} onChange={(e) => set('rateDouble', Number(e.target.value))} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1 text-sm">
            <li>Mon–Thu {rules.normalStart}–{rules.normalEnd}: Normal time</li>
            <li>Friday {rules.normalStart}–{rules.fridayEnd} (no lunch): Normal time</li>
            <li>Tea {rules.teaStart}–{rules.teaEnd}, lunch {rules.lunchStart}–{rules.lunchEnd}: unpaid</li>
            {RATE_FIELDS.map(({ key, label }) => (
              <li key={key}>
                {label}: {BUCKET_LABEL[rules[key] as RateBucket]}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
        Save time rules
      </Button>
    </form>
  );
}
