'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Loader2, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { entryDetailsFor, findProjectMatch, isNptProject, projectLabel } from '@/lib/projects';
import type { Project } from '@/lib/schemas';

interface StartTimerFormProps {
  projects: Project[];
  onStart: (input: { projectId: string; task: string; description: string }) => Promise<void>;
}

/** Project search + picker, with a required reason for NPT projects. */
export function StartTimerForm({ projects, onStart }: StartTimerFormProps) {
  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState('');
  const [nptReason, setNptReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const sorted = useMemo(
    () => [...projects].sort((a, b) => (a.proj_no ?? '').localeCompare(b.proj_no ?? '')),
    [projects],
  );
  const selected = sorted.find((p) => p.id === projectId) ?? null;
  const needsReason = isNptProject(selected);
  const searchMatch = search.trim() ? findProjectMatch(sorted, search) : null;

  function handleSearch(value: string) {
    setSearch(value);
    const match = findProjectMatch(sorted, value);
    setProjectId(match?.id ?? '');
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selected) return setError('Select a project first.');
    if (needsReason && !nptReason.trim()) return setError('Enter a reason for NPT.');
    setError(null);
    setIsStarting(true);
    try {
      await onStart({ projectId: selected.id, ...entryDetailsFor(selected, nptReason) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the timer.');
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="projectSearch">
          Search project <span className="font-normal text-muted-foreground">(number or name)</span>
        </Label>
        <Input
          id="projectSearch"
          placeholder="Type a project number or name…"
          autoComplete="off"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
        />
        {search.trim() && (
          <p className={searchMatch ? 'text-xs text-emerald-600' : 'text-xs text-destructive'}>
            {searchMatch ? `✓ ${searchMatch.name}` : 'No project found'}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="projectSelect">Project</Label>
        <Select
          value={projectId}
          onValueChange={(v) => {
            setProjectId(v);
            setError(null);
          }}
        >
          <SelectTrigger id="projectSelect">
            <SelectValue placeholder="Select a project" />
          </SelectTrigger>
          <SelectContent>
            {sorted.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {projectLabel(p)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {needsReason && (
        <div className="space-y-2">
          <Label htmlFor="nptReason">
            Reason for NPT <span className="text-destructive">*</span>
          </Label>
          <Input
            id="nptReason"
            placeholder="Explain the non-productive time…"
            value={nptReason}
            onChange={(e) => setNptReason(e.target.value)}
          />
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={isStarting || projects.length === 0}>
        {isStarting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Play className="mr-2 h-4 w-4" aria-hidden />}
        Start timer
      </Button>
      {projects.length === 0 && (
        <p className="text-center text-xs text-muted-foreground">No projects yet. An administrator needs to add one.</p>
      )}
    </form>
  );
}
