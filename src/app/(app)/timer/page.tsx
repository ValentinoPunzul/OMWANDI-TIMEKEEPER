'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { MyTimer } from '@/components/timer/my-timer';
import { TeamTimers } from '@/components/timer/team-timers';
import { useTimekeeper } from '@/context/timekeeper-context';
import { isTeamLeader } from '@/lib/permissions';

export default function TimerPage() {
  const { currentUser } = useTimekeeper();
  if (!currentUser) return null;

  const viewer = {
    employeeId: currentUser.employee?.id ?? null,
    role: currentUser.role,
    designation: currentUser.designation,
  };
  const isForeman = currentUser.role === 'Foreman';
  const isLeader = isTeamLeader(currentUser);

  if (!currentUser.employee) {
    return (
      <Alert>
        <AlertTitle>No employee record linked</AlertTitle>
        <AlertDescription>
          Your login is not linked to an employee in QMS, so there is no timer to show. Ask an
          administrator to set your employee number in QMS.
        </AlertDescription>
      </Alert>
    );
  }

  if (isForeman || isLeader) return <TeamTimers viewer={viewer} isLeaderView={isLeader && !isForeman} />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Live timer</h1>
      <MyTimer employee={currentUser.employee} />
    </div>
  );
}
