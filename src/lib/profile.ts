import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
  type Firestore,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { employeeNumberFromEmail } from '@/lib/auth';
import {
  TIMEKEEPER_ROLES,
  type CurrentUser,
  type Employee,
  type TimekeeperMember,
  type TimekeeperRole,
} from '@/lib/types';

/**
 * Timekeeper role comes from `timekeeper_members/{uid}` (admin-managed).
 * Until someone is given a membership, a QMS admin bootstraps as Administrator
 * so they can assign roles; everyone else is an Employee.
 */
export function resolveRole(
  member: Partial<TimekeeperMember> | null,
  qmsRole: string | null | undefined,
): TimekeeperRole {
  const role = member?.role;
  if (role && (TIMEKEEPER_ROLES as readonly string[]).includes(role)) return role;
  return qmsRole === 'admin' ? 'Administrator' : 'Employee';
}

/** Reads a doc, treating permission-denied as "not there" (rules may not cover it yet). */
async function safeGet<T>(firestore: Firestore, path: string): Promise<T | null> {
  try {
    const snap = await getDoc(doc(firestore, path));
    return snap.exists() ? (snap.data() as T) : null;
  } catch (err) {
    if ((err as { code?: string }).code === 'permission-denied') return null;
    throw err;
  }
}

async function findEmployee(
  firestore: Firestore,
  employeeId: string | null | undefined,
  employeeNumber: string | null,
): Promise<Employee | null> {
  if (employeeId) {
    const data = await safeGet<Omit<Employee, 'id'>>(firestore, `employees/${employeeId}`);
    if (data) return { id: employeeId, ...data };
  }
  if (!employeeNumber) return null;

  // Employee numbers are stored as typed; logins are lowercased.
  const candidates = Array.from(new Set([employeeNumber, employeeNumber.toUpperCase()]));
  const snap = await getDocs(
    query(
      collection(firestore, 'employees'),
      where('employeeNumber', 'in', candidates),
      limit(1),
    ),
  );
  const first = snap.docs[0];
  return first ? ({ id: first.id, ...first.data() } as Employee) : null;
}

/** Builds the app's view of the signed-in person from shared + Timekeeper data. */
export async function loadCurrentUser(firestore: Firestore, user: User): Promise<CurrentUser> {
  const employeeNumber = employeeNumberFromEmail(user.email);
  const [qmsUser, member] = await Promise.all([
    safeGet<{ role?: string; displayName?: string }>(firestore, `users/${user.uid}`),
    safeGet<TimekeeperMember>(firestore, `timekeeper_members/${user.uid}`),
  ]);
  const employee = await findEmployee(firestore, member?.employeeId, employeeNumber);

  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: employee?.name || qmsUser?.displayName || user.displayName || user.email || '',
    employeeNumber: employee?.employeeNumber ?? employeeNumber,
    employee,
    role: resolveRole(member, qmsUser?.role),
    designation: employee?.designation ?? '',
  };
}
