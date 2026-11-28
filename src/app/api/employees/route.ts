import { apiHandler } from '@/lib/server/http';
import { toViewer } from '@/lib/server/current-user';
import { listTeamEmployees } from '@/lib/server/employees';
import { visibleEmployeeIds } from '@/lib/team';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** QMS employees (read-only) with Timekeeper roles, limited to who the caller may see. */
export const GET = apiHandler('any', async ({ user }) => {
  const employees = await listTeamEmployees();
  const visible = visibleEmployeeIds(toViewer(user), employees);
  return visible === null ? employees : employees.filter((e) => visible.has(e.id));
});
