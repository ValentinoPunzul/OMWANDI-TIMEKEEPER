import type { TimekeeperRole } from '@/lib/types';

export type AppView = 'dashboard' | 'timer' | 'projects' | 'team' | 'timesheets' | 'settings';

export const ALL_VIEWS: readonly AppView[] = [
  'dashboard',
  'timer',
  'projects',
  'team',
  'timesheets',
  'settings',
];

const TEAM_MEMBER_VIEWS: readonly AppView[] = ['timer', 'projects'];

interface Subject {
  role: TimekeeperRole;
  designation?: string | null;
}

/** Team Leaders are identified by designation; their role is usually Employee. */
export function isTeamLeader(subject: Subject): boolean {
  return (subject.designation ?? '').toLowerCase().includes('team leader');
}

/** Ported from the old app: Admin, Foreman, Team Leader, or a foreman designation. */
export function isManager(subject: Subject): boolean {
  const desig = (subject.designation ?? '').toLowerCase();
  return (
    subject.role === 'Administrator' ||
    subject.role === 'Foreman' ||
    desig.includes('team leader') ||
    desig.includes('foreman')
  );
}

export function isAdmin(subject: Subject): boolean {
  return subject.role === 'Administrator';
}

/** Regular team members only get Live Timer and Projects. */
export function allowedViews(subject: Subject): readonly AppView[] {
  return isManager(subject) ? ALL_VIEWS : TEAM_MEMBER_VIEWS;
}

export function canView(subject: Subject, view: AppView): boolean {
  return allowedViews(subject).includes(view);
}

/** Admins land on the dashboard, everyone else on the timer. */
export function defaultView(subject: Subject): AppView {
  return isAdmin(subject) ? 'dashboard' : 'timer';
}

export const VIEW_PATHS: Record<AppView, string> = {
  dashboard: '/',
  timer: '/timer',
  projects: '/projects',
  team: '/team',
  timesheets: '/timesheets',
  settings: '/settings',
};

/** Maps a pathname to its view, or null if it is not a gated app view. */
export function viewForPath(pathname: string): AppView | null {
  if (pathname === '/') return 'dashboard';
  const match = ALL_VIEWS.find((v) => v !== 'dashboard' && pathname.startsWith(VIEW_PATHS[v]));
  return match ?? null;
}
