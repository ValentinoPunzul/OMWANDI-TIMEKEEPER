/** Timekeeper's own role model, separate from QMS roles. */
export const TIMEKEEPER_ROLES = ['Administrator', 'Foreman', 'Employee'] as const;
export type TimekeeperRole = (typeof TIMEKEEPER_ROLES)[number];

/** Shared OMWANDI employee record (`employees/{id}`, owned by QMS; read-only here). */
export interface Employee {
  id: string;
  name: string;
  designation: string;
  department?: string | null;
  subDepartment?: string | null;
  reportsTo?: string | null;
  avatarUrl?: string | null;
  employeeNumber?: string | null;
  status?: 'Active' | 'Resigned';
}

/**
 * Timekeeper-only data about an employee (`timekeeper_members/{employeeId}`).
 * Keyed by QMS employee id so roles can be set before someone has a login.
 */
export interface TimekeeperMember {
  role: TimekeeperRole;
  color?: string | null;
}

/** QMS employee plus their Timekeeper role, as the Team / Timer screens see it. */
export interface TeamEmployee extends Employee {
  role: TimekeeperRole;
  color: string | null;
}

/** The signed-in person as the app sees them. */
export interface CurrentUser {
  uid: string;
  email: string;
  displayName: string;
  employeeNumber: string | null;
  employee: Employee | null;
  role: TimekeeperRole;
  designation: string;
}
