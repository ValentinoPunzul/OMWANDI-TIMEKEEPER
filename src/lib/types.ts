/** Timekeeper's own role model, separate from QMS roles. */
export const TIMEKEEPER_ROLES = ['Administrator', 'Foreman', 'Employee'] as const;
export type TimekeeperRole = (typeof TIMEKEEPER_ROLES)[number];

/** Shared OMWANDI employee record (`employees/{id}`, owned by QMS/HR). */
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

/** Timekeeper membership (`timekeeper_members/{uid}`), writable only by Timekeeper admins. */
export interface TimekeeperMember {
  role: TimekeeperRole;
  employeeId?: string | null;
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
