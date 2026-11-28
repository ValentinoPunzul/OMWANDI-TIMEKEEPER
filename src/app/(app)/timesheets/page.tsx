'use client';

import { TimesheetsView } from '@/components/timesheets/timesheets-view';
import { useTimekeeper } from '@/context/timekeeper-context';
import { isManager } from '@/lib/permissions';

export default function TimesheetsPage() {
  const { currentUser } = useTimekeeper();
  if (!currentUser) return null;
  return <TimesheetsView canEdit={isManager(currentUser)} />;
}
