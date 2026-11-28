import 'server-only';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminDb } from '@/firebase/admin';
import { employeeNumberFromEmail } from '@/lib/auth';
import { QMS_COLLECTIONS, TK_COLLECTIONS } from '@/lib/collections';
import { resolveRole } from '@/lib/roles';
import type { Viewer } from '@/lib/team';
import type { CurrentUser, Employee, TimekeeperMember } from '@/lib/types';

async function findEmployeeByNumber(employeeNumber: string | null): Promise<Employee | null> {
  if (!employeeNumber) return null;
  // QMS stores employee numbers as typed; login emails are lowercased.
  const candidates = Array.from(new Set([employeeNumber, employeeNumber.toUpperCase()]));
  const snap = await adminDb()
    .collection(QMS_COLLECTIONS.employees)
    .where('employeeNumber', 'in', candidates)
    .limit(1)
    .get();
  const first = snap.docs[0];
  return first ? { id: first.id, ...(first.data() as Omit<Employee, 'id'>) } : null;
}

/** Builds the signed-in person from QMS data (read-only) plus their Timekeeper membership. */
export async function loadCurrentUser(token: DecodedIdToken): Promise<CurrentUser> {
  const db = adminDb();
  const employeeNumber = employeeNumberFromEmail(token.email);
  const [qmsUserSnap, employee] = await Promise.all([
    db.collection(QMS_COLLECTIONS.users).doc(token.uid).get(),
    findEmployeeByNumber(employeeNumber),
  ]);
  const qmsUser = qmsUserSnap.data() as { role?: string; displayName?: string } | undefined;
  const memberSnap = employee
    ? await db.collection(TK_COLLECTIONS.members).doc(employee.id).get()
    : null;
  const member = memberSnap?.data() as TimekeeperMember | undefined;

  return {
    uid: token.uid,
    email: token.email ?? '',
    displayName: employee?.name || qmsUser?.displayName || token.name || token.email || '',
    employeeNumber: employee?.employeeNumber ?? employeeNumber,
    employee,
    role: resolveRole(member, qmsUser?.role),
    designation: employee?.designation ?? '',
  };
}

export function toViewer(user: CurrentUser): Viewer {
  return { employeeId: user.employee?.id ?? null, role: user.role, designation: user.designation };
}
