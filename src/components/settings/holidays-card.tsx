'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { useApiData, useApiMutation } from '@/hooks/use-api';
import { useToast } from '@/hooks/use-toast';
import type { Holiday } from '@/lib/schemas';

/** YYYY-MM-DD → DD/MM/YYYY */
const dmy = (iso: string) => iso.split('-').reverse().join('/');

export function HolidaysCard() {
  const { toast } = useToast();
  const mutate = useApiMutation();
  const query = useApiData<Holiday[]>('/api/holidays');
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!date) return setError('Pick a date.');
    setAdding(true);
    setError(null);
    try {
      await mutate('/api/holidays', 'POST', { date, name: name.trim() });
      await query.reload();
      setDate('');
      setName('');
      toast({ title: 'Holiday added' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the holiday.');
    } finally {
      setAdding(false);
    }
  }

  async function remove(holiday: Holiday) {
    try {
      await mutate(`/api/holidays/${holiday.id}`, 'DELETE');
      await query.reload();
      toast({ title: 'Holiday removed' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: err instanceof Error ? err.message : undefined });
    }
  }

  const holidays = query.data ?? [];

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Public holidays</CardTitle>
        <CardDescription>Time worked on these dates is paid at the public holiday rate.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3" noValidate>
          <div className="space-y-2">
            <Label htmlFor="hol-date">Date</Label>
            <Input id="hol-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="min-w-[200px] flex-1 space-y-2">
            <Label htmlFor="hol-name">Name</Label>
            <Input id="hol-name" placeholder="e.g. Independence Day" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <Button type="submit" disabled={adding}>
            {adding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Plus className="mr-2 h-4 w-4" aria-hidden />}
            Add
          </Button>
        </form>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        {query.error && <p className="text-sm text-destructive">{query.error}</p>}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!query.isLoading && holidays.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                  No public holidays yet.
                </TableCell>
              </TableRow>
            )}
            {holidays.map((h) => (
              <TableRow key={h.id}>
                <TableCell className="font-mono">{dmy(h.date)}</TableCell>
                <TableCell>{h.name || '—'}</TableCell>
                <TableCell>
                  <ConfirmDialog
                    title={`Remove ${dmy(h.date)}?`}
                    description="Time on this date will be classified like a normal day."
                    confirmLabel="Remove"
                    onConfirm={() => remove(h)}
                    trigger={
                      <Button variant="ghost" size="icon" aria-label={`Remove holiday ${dmy(h.date)}`}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    }
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
