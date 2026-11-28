'use client';

import { useMemo, useState } from 'react';
import { Pencil } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { RoleDialog } from '@/components/team/role-dialog';
import { useApiData, useApiMutation } from '@/hooks/use-api';
import { useToast } from '@/hooks/use-toast';
import { initials } from '@/lib/time-format';
import { formatHours } from '@/lib/timeRules';
import type { HoursSummary } from '@/lib/schemas';
import type { TeamEmployee, TimekeeperRole } from '@/lib/types';

export function TeamView({ canEdit }: { canEdit: boolean }) {
  const { toast } = useToast();
  const mutate = useApiMutation();
  const employeesQuery = useApiData<TeamEmployee[]>('/api/employees');
  const hoursQuery = useApiData<HoursSummary>('/api/stats/hours');
  const [search, setSearch] = useState('');
  const [showResigned, setShowResigned] = useState(false);
  const [editing, setEditing] = useState<TeamEmployee | null>(null);

  const employees = useMemo(() => employeesQuery.data ?? [], [employeesQuery.data]);
  const byId = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter(
      (e) =>
        (showResigned || e.status !== 'Resigned') &&
        (!q ||
          e.name?.toLowerCase().includes(q) ||
          e.employeeNumber?.toLowerCase().includes(q) ||
          e.designation?.toLowerCase().includes(q) ||
          e.department?.toLowerCase().includes(q)),
    );
  }, [employees, search, showResigned]);

  if (employeesQuery.isLoading) return <FullPageSpinner label="Loading team…" />;
  if (employeesQuery.error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{employeesQuery.error}</AlertDescription>
      </Alert>
    );
  }

  const hours = hoursQuery.data?.byEmployee ?? {};

  async function saveRole(input: { role: TimekeeperRole; color: string }) {
    if (!editing) return;
    await mutate(`/api/employees/${editing.id}/role`, 'PUT', input);
    await employeesQuery.reload();
    toast({ title: `${editing.name} is now ${input.role}` });
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="text-sm text-muted-foreground">
          Employees come from QMS. Add or change people there; here you set their Timekeeper role.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Input
          className="max-w-sm"
          placeholder="Search name, number, designation…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search team"
        />
        <div className="flex items-center gap-2">
          <Switch id="show-resigned" checked={showResigned} onCheckedChange={setShowResigned} />
          <Label htmlFor="show-resigned">Show resigned</Label>
        </div>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Reports to</TableHead>
              <TableHead className="text-right">Logged</TableHead>
              {canEdit && <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No employees match.
                </TableCell>
              </TableRow>
            )}
            {visible.map((e) => (
              <TableRow key={e.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                      style={{ background: e.color ?? '#1d4ed8' }}
                      aria-hidden
                    >
                      {initials(e.name ?? '')}
                    </span>
                    <div>
                      <p className="font-medium">
                        {e.name}
                        {e.status === 'Resigned' && (
                          <Badge variant="outline" className="ml-2">
                            Resigned
                          </Badge>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{e.employeeNumber || 'No employee number'}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{e.designation || '—'}</TableCell>
                <TableCell>{e.department || '—'}</TableCell>
                <TableCell>
                  <Badge variant={e.role === 'Employee' ? 'secondary' : 'default'}>{e.role}</Badge>
                </TableCell>
                <TableCell>{(e.reportsTo && byId.get(e.reportsTo)?.name) || '—'}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatHours(hours[e.id] ?? 0)}</TableCell>
                {canEdit && (
                  <TableCell>
                    <Button variant="ghost" size="icon" aria-label={`Edit role for ${e.name}`} onClick={() => setEditing(e)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {canEdit && <RoleDialog employee={editing} onOpenChange={(open) => !open && setEditing(null)} onSave={saveRole} />}
    </div>
  );
}
