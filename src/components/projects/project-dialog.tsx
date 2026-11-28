'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { Project, ProjectInput } from '@/lib/schemas';

interface ProjectDialogProps {
  open: boolean;
  project: Project | null;
  onOpenChange: (open: boolean) => void;
  onSave: (input: ProjectInput) => Promise<void>;
}

interface FormState {
  proj_no: string;
  name: string;
  client: string;
  status: string;
  vessel_name: string;
  project_foreman: string;
  open_project: boolean;
  budget_hours: string;
  color: string;
}

const toForm = (p: Project | null): FormState => ({
  proj_no: p?.proj_no ?? '',
  name: p?.name ?? '',
  client: p?.client ?? '',
  status: p?.status ?? '',
  vessel_name: p?.vessel_name ?? '',
  project_foreman: p?.project_foreman ?? '',
  open_project: !!p?.open_project,
  budget_hours: p?.budget_hours != null ? String(p.budget_hours) : '',
  color: p?.color ?? '#1d4ed8',
});

const TEXT_FIELDS: { key: keyof FormState; label: string; placeholder?: string }[] = [
  { key: 'proj_no', label: 'Project number', placeholder: 'e.g. P1001' },
  { key: 'name', label: 'Project name' },
  { key: 'client', label: 'Client' },
  { key: 'status', label: 'Status', placeholder: 'e.g. Active' },
  { key: 'vessel_name', label: 'Vessel' },
  { key: 'project_foreman', label: 'Project foreman', placeholder: 'e.g. ELBIE ENGELBRECHT' },
];

/** Add / edit a project (administrators). */
export function ProjectDialog({ open, project, onOpenChange, onSave }: ProjectDialogProps) {
  const [form, setForm] = useState<FormState>(() => toForm(project));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(toForm(project));
      setError(null);
    }
  }, [open, project]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) return setError('Project name is required.');
    const budget = form.budget_hours.trim() ? Number(form.budget_hours) : undefined;
    if (budget !== undefined && (!Number.isFinite(budget) || budget < 0)) {
      return setError('Budget hours must be a positive number.');
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        proj_no: form.proj_no.trim(),
        name: form.name.trim(),
        client: form.client.trim(),
        status: form.status.trim(),
        vessel_name: form.vessel_name.trim(),
        project_foreman: form.project_foreman.trim(),
        open_project: form.open_project,
        color: form.color,
        ...(form.open_project || budget === undefined ? {} : { budget_hours: budget }),
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the project.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{project ? 'Edit project' : 'New project'}</DialogTitle>
          <DialogDescription>
            {project?.scoro_id ? 'Linked to Scoro: Scoro updates may overwrite these fields.' : 'Projects can also be created automatically from Scoro.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
          {TEXT_FIELDS.map(({ key, label, placeholder }) => (
            <div key={key} className={key === 'name' ? 'space-y-2 sm:col-span-2' : 'space-y-2'}>
              <Label htmlFor={`proj-${key}`}>{label}</Label>
              <Input
                id={`proj-${key}`}
                placeholder={placeholder}
                value={form[key] as string}
                onChange={(e) => set(key, e.target.value)}
              />
            </div>
          ))}
          <div className="flex items-center justify-between rounded-md border p-3 sm:col-span-2">
            <div>
              <Label htmlFor="proj-open">Open project</Label>
              <p className="text-xs text-muted-foreground">No hour budget (e.g. NPT, workshop).</p>
            </div>
            <Switch id="proj-open" checked={form.open_project} onCheckedChange={(v) => set('open_project', v)} />
          </div>
          {!form.open_project && (
            <div className="space-y-2">
              <Label htmlFor="proj-budget">Budget hours</Label>
              <Input
                id="proj-budget"
                type="number"
                min={0}
                step="0.5"
                value={form.budget_hours}
                onChange={(e) => set('budget_hours', e.target.value)}
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="proj-color">Colour</Label>
            <Input id="proj-color" type="color" className="h-10 p-1" value={form.color} onChange={(e) => set('color', e.target.value)} />
          </div>
          {error && (
            <p className="text-sm text-destructive sm:col-span-2" role="alert">
              {error}
            </p>
          )}
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
