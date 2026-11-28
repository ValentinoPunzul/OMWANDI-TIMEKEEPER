import { isAdmin, isManager } from '@/lib/permissions';
import type { Employee, TimekeeperRole } from '@/lib/types';

export interface Viewer {
  employeeId: string | null;
  role: TimekeeperRole;
  designation: string;
}

type TeamSource = Pick<Employee, 'id' | 'designation' | 'department' | 'reportsTo'>;

const lower = (v: string | null | undefined) => (v ?? '').toLowerCase();
const isForemanOrLeader = (e: TeamSource) =>
  lower(e.designation).includes('foreman') || lower(e.designation).includes('team leader');

/** Direct reports plus their direct reports (ported from the old Foreman view). */
function reportsTree(viewerId: string, employees: readonly TeamSource[]): string[] {
  const direct = employees.filter((e) => e.reportsTo === viewerId).map((e) => e.id);
  const sub = employees.filter((e) => e.reportsTo && direct.includes(e.reportsTo)).map((e) => e.id);
  return [...direct, ...sub];
}

/** Team Leaders cover all Projects-department floor staff (no foremen or managers). */
function projectsFloorStaff(viewerId: string, employees: readonly TeamSource[]): string[] {
  return employees
    .filter(
      (e) =>
        e.id !== viewerId &&
        lower(e.department) === 'projects' &&
        !lower(e.designation).includes('foreman') &&
        !lower(e.designation).includes('manager'),
    )
    .map((e) => e.id);
}

/**
 * Employees whose time the viewer may see and manage.
 * Returns null for "everyone" (administrators).
 */
export function visibleEmployeeIds(
  viewer: Viewer,
  employees: readonly TeamSource[],
): Set<string> | null {
  if (isAdmin(viewer)) return null;
  if (!viewer.employeeId) return new Set();

  const ids = new Set<string>([viewer.employeeId]);
  if (!isManager(viewer)) return ids;

  reportsTree(viewer.employeeId, employees).forEach((id) => ids.add(id));
  const isLeaderOnly = viewer.role !== 'Foreman' && lower(viewer.designation).includes('team leader');
  if (isLeaderOnly) projectsFloorStaff(viewer.employeeId, employees).forEach((id) => ids.add(id));
  return ids;
}

export function canAccessEmployee(
  viewer: Viewer,
  employeeId: string,
  employees: readonly TeamSource[],
): boolean {
  const ids = visibleEmployeeIds(viewer, employees);
  return ids === null || ids.has(employeeId);
}

/**
 * People a Foreman / Team Leader can run timers for: their team minus other
 * foremen and team leaders, with the viewer first so they can time themselves.
 */
export function timerTeamIds(viewer: Viewer, employees: readonly TeamSource[]): string[] {
  const visible = visibleEmployeeIds(viewer, employees);
  const pool = visible === null ? employees : employees.filter((e) => visible.has(e.id));
  const team = pool.filter((e) => e.id !== viewer.employeeId && !isForemanOrLeader(e)).map((e) => e.id);
  return viewer.employeeId ? [viewer.employeeId, ...team] : team;
}
