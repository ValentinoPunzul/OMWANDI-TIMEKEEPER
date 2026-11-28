import 'server-only';
import { adminDb } from '@/firebase/admin';
import { QMS_COLLECTIONS, TK_COLLECTIONS } from '@/lib/collections';
import { notFound } from '@/lib/server/http';
import type { Employee, TeamEmployee, TimekeeperMember, TimekeeperRole } from '@/lib/types';

/** All QMS employees (read-only) merged with their Timekeeper role and colour. */
export async function listTeamEmployees(): Promise<TeamEmployee[]> {
  const db = adminDb();
  const [employeesSnap, membersSnap] = await Promise.all([
    db.collection(QMS_COLLECTIONS.employees).get(),
    db.collection(TK_COLLECTIONS.members).get(),
  ]);
  const members = new Map(membersSnap.docs.map((d) => [d.id, d.data() as TimekeeperMember]));

  return employeesSnap.docs
    .map((d) => {
      const employee = { id: d.id, ...(d.data() as Omit<Employee, 'id'>) };
      const member = members.get(d.id);
      return { ...employee, role: member?.role ?? 'Employee', color: member?.color ?? null };
    })
    .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
}

/** Sets an employee's Timekeeper role. The QMS employee record itself is never written. */
export async function setMemberRole(
  employeeId: string,
  input: { role: TimekeeperRole; color?: string },
): Promise<TimekeeperMember> {
  const db = adminDb();
  const employee = await db.collection(QMS_COLLECTIONS.employees).doc(employeeId).get();
  if (!employee.exists) throw notFound('Employee not found.');

  const member: TimekeeperMember = { role: input.role, ...(input.color ? { color: input.color } : {}) };
  await db
    .collection(TK_COLLECTIONS.members)
    .doc(employeeId)
    .set({ ...member, updated_at: new Date().toISOString() }, { merge: true });
  return member;
}
