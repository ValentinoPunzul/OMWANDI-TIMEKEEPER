'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { TIMEKEEPER_ROLES, type TeamEmployee, type TimekeeperRole } from '@/lib/types';

/** Avatar colours from the old app. */
export const AVATAR_COLORS = ['#1d4ed8', '#7c3aed', '#db2777', '#e11d48', '#ea580c', '#ca8a04', '#16a34a', '#0891b2'];

interface RoleDialogProps {
  employee: TeamEmployee | null;
  onOpenChange: (open: boolean) => void;
  onSave: (input: { role: TimekeeperRole; color: string }) => Promise<void>;
}

/** Sets an employee's Timekeeper role and colour (QMS details are edited in QMS). */
export function RoleDialog({ employee, onOpenChange, onSave }: RoleDialogProps) {
  const [role, setRole] = useState<TimekeeperRole>('Employee');
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (employee) {
      setRole(employee.role);
      setColor(employee.color ?? AVATAR_COLORS[0]);
      setError(null);
    }
  }, [employee]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await onSave({ role, color });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={!!employee} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{employee?.name}</DialogTitle>
          <DialogDescription>
            Timekeeper role and colour. Name, designation, department and reporting line are managed in QMS.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tk-role">Timekeeper role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as TimekeeperRole)}>
              <SelectTrigger id="tk-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEKEEPER_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Team Leaders are recognised from their QMS designation. A role change applies the next time the person opens the app.
            </p>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Colour</legend>
            <div className="flex flex-wrap gap-2">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Colour ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  className={cn('flex h-8 w-8 items-center justify-center rounded-full ring-offset-2', color === c && 'ring-2 ring-ring')}
                  style={{ background: c }}
                >
                  {color === c && <Check className="h-4 w-4 text-white" aria-hidden />}
                </button>
              ))}
            </div>
          </fieldset>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
