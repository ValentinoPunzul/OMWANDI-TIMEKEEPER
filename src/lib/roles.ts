import { TIMEKEEPER_ROLES, type TimekeeperMember, type TimekeeperRole } from '@/lib/types';

/**
 * Timekeeper role comes from `timekeeper_members/{uid}` (managed in Timekeeper).
 * Until someone has a membership, a QMS admin bootstraps as Administrator so they
 * can assign roles; everyone else is an Employee. QMS roles are only read.
 */
export function resolveRole(
  member: Partial<TimekeeperMember> | null | undefined,
  qmsRole: string | null | undefined,
): TimekeeperRole {
  const role = member?.role;
  if (role && (TIMEKEEPER_ROLES as readonly string[]).includes(role)) return role;
  return qmsRole === 'admin' ? 'Administrator' : 'Employee';
}
