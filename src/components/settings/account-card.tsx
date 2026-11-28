'use client';

import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useTimekeeper } from '@/context/timekeeper-context';

export function AccountCard() {
  const { currentUser, signOut } = useTimekeeper();
  if (!currentUser) return null;
  const rows: [string, string][] = [
    ['Name', currentUser.displayName],
    ['Employee number', currentUser.employeeNumber?.toUpperCase() ?? '—'],
    ['Timekeeper role', currentUser.role],
    ['Designation', currentUser.designation || '—'],
    ['Department', currentUser.employee?.department || '—'],
  ];
  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Account</CardTitle>
        <CardDescription>Your details come from QMS. Your password is the same as your QMS login.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="divide-y">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2 text-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <Button variant="destructive" className="mt-6" onClick={() => signOut()}>
          <LogOut className="mr-2 h-4 w-4" aria-hidden />
          Sign out
        </Button>
      </CardContent>
    </Card>
  );
}
