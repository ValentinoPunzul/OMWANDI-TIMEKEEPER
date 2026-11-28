'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { IdSelect } from '@/components/id-select';
import { validateEntryTimes } from '@/lib/entries';
import { projectLabel } from '@/lib/projects';
import { fromLocalInput, toLocalInput } from '@/lib/reports';
import type { HydratedEntry, Project, UpdateEntryInput } from '@/lib/schemas';

interface EntryDialogProps {
  entry: HydratedEntry | null;
  projects: Project[];
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, input: UpdateEntryInput) => Promise<void>;
}

interface FormState {
  project_id: string;
  task: string;
  description: string;
  start: string;
  end: string;
}

const toForm = (e: HydratedEntry | null): FormState => ({
  project_id: e?.project_id ?? '',
  task: e?.task ?? '',
  description: e?.description ?? '',
  start: toLocalInput(e?.start_time),
  end: toLocalInput(e?.end_time),
});

/** Corrects a finished time entry (managers). Times are Namibian time. */
export function EntryDialog({ entry, projects, onOpenChange, onSave }: EntryDialogProps) {
  const [form, setForm] = useState<FormState>(() => toForm(entry));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(toForm(entry));
    setError(null);
  }, [entry]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!entry) return;
    const start = fromLocalInput(form.start);
    const end = fromLocalInput(form.end);
    if (!start || !end) return setError('Enter a valid start and end time.');
    const timeError = validateEntryTimes(start, end);
    if (timeError) return setError(timeError);
    if (!form.project_id) return setError('Choose a project.');
    setSaving(true);
    try {
      await onSave(entry.id, {
        project_id: form.project_id,
        task: form.task,
        description: form.description,
        start_time: start,
        end_time: end,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the entry.');
    } finally {
      setSaving(false);
    }
  }

  const projectOptions = projects.map((p) => ({ id: p.id, label: projectLabel(p) }));

  return (
    <Dialog open={!!entry} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit time entry</DialogTitle>
            <DialogDescription>{entry?.employee_name}. Times are Namibian time.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Project</Label>
            <IdSelect label="Project" value={form.project_id} options={projectOptions} onChange={(v) => set('project_id', v)} allowAll={false} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="entry-start">Start</Label>
              <Input id="entry-start" type="datetime-local" value={form.start} onChange={(e) => set('start', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-end">End</Label>
              <Input id="entry-end" type="datetime-local" value={form.end} onChange={(e) => set('end', e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="entry-task">Task</Label>
            <Input id="entry-task" value={form.task} maxLength={200} onChange={(e) => set('task', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entry-description">Description</Label>
            <Input id="entry-description" value={form.description} maxLength={1000} onChange={(e) => set('description', e.target.value)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
