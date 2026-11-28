'use client';

import { ProjectsView } from '@/components/projects/projects-view';
import { useTimekeeper } from '@/context/timekeeper-context';
import { isAdmin } from '@/lib/permissions';

export default function ProjectsPage() {
  const { currentUser } = useTimekeeper();
  if (!currentUser) return null;
  return <ProjectsView canEdit={isAdmin(currentUser)} />;
}
