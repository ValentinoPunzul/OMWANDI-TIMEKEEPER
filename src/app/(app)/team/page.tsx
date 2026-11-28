'use client';

import { TeamView } from '@/components/team/team-view';
import { useTimekeeper } from '@/context/timekeeper-context';
import { isAdmin } from '@/lib/permissions';

export default function TeamPage() {
  const { currentUser } = useTimekeeper();
  if (!currentUser) return null;
  return <TeamView canEdit={isAdmin(currentUser)} />;
}
