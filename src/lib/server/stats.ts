import 'server-only';
import { adminDb } from '@/firebase/admin';
import { TK_COLLECTIONS } from '@/lib/collections';
import { listTeamEmployees } from '@/lib/server/employees';
import { visibleEmployeeIds, type Viewer } from '@/lib/team';
import type { HoursSummary } from '@/lib/schemas';

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Sums finished entries. Reads only the two fields it needs. */
export async function hoursSummary(viewer: Viewer): Promise<HoursSummary> {
  const [snap, employees] = await Promise.all([
    adminDb().collection(TK_COLLECTIONS.timeEntries).select('project_id', 'employee_id', 'total_hours').get(),
    listTeamEmployees(),
  ]);
  const visible = visibleEmployeeIds(viewer, employees);

  const byProject: Record<string, number> = {};
  const byEmployee: Record<string, number> = {};
  for (const doc of snap.docs) {
    const { project_id, employee_id, total_hours } = doc.data() as {
      project_id?: string;
      employee_id?: string;
      total_hours?: number;
    };
    const hours = typeof total_hours === 'number' && total_hours > 0 ? total_hours : 0;
    if (!hours) continue;
    if (project_id) byProject[project_id] = (byProject[project_id] ?? 0) + hours;
    if (employee_id && (visible === null || visible.has(employee_id))) {
      byEmployee[employee_id] = (byEmployee[employee_id] ?? 0) + hours;
    }
  }
  for (const k of Object.keys(byProject)) byProject[k] = round2(byProject[k]);
  for (const k of Object.keys(byEmployee)) byEmployee[k] = round2(byEmployee[k]);
  return { byProject, byEmployee };
}
