import 'server-only';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminDb } from '@/firebase/admin';
import { employeeNumberFromEmail } from '@/lib/auth';
import { QMS_COLLECTIONS, TK_COLLECTIONS } from '@/lib/collections';
import { resolveRole } from '@/lib/roles';
import type { CurrentUser, Employee, TimekeeperMember } from '@/lib/types';

async function findEmployee(
  employeeId: string | null | undefined,
  employeeNumber: string | null,
): Promise<Employee | null> {
  const db = adminDb();
  if (employeeId) {
    const snap = await db.collection(QMS_COLLECTIONS.employees).doc(employeeId).get();
    if (snap.exists) return { id: snap.id, ...(snap.data() as Omit<Employee, 'id'>) };
  }
  if (!employeeNumber) return null;

  // QMS stores employee numbers as typed; login emails are lowercased.
  const candidates = Array.from(new Set([employeeNumber, employeeNumber.toUpperCase()]));
  const snap = await db
    .collection(QMS_COLLECTIONS.employees)
    .where('employeeNumber', 'in', candidates)
    .limit(1)
    .get();
  const first = snap.docs[0];
  return first ? { id: first.id, ...(first.data() as Omit<Employee, 'id'>) } : null;
}

/** Builds the signed-in person from QMS data (read-only) plus Timekeeper membership. */
export async function loadCurrentUser(token: DecodedIdToken): Promise<CurrentUser> {
  const db = adminDb();
  const employeeNumber = employeeNumberFromEmail(token.email);
  const [qmsUserSnap, memberSnap] = await Promise.all([
    db.collection(QMS_COLLECTIONS.users).doc(token.uid).get(),
    db.collection(TK_COLLECTIONS.members).doc(token.uid).get(),
  ]);
  const qmsUser = qmsUserSnap.data() as { role?: string; displayName?: string } | undefined;
  const member = memberSnap.data() as TimekeeperMember | undefined;
  const employee = await findEmployee(member?.employeeId, employeeNumber);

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
