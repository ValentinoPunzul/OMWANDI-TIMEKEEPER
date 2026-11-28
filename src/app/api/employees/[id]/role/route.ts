import { apiHandler, readJson } from '@/lib/server/http';
import { setMemberRole } from '@/lib/server/employees';
import { memberUpdateSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = { id: string };

/** Sets an employee's Timekeeper role (and colour). Never touches the QMS employee. */
export const PUT = apiHandler<Params>('admin', async ({ request, params }) =>
  setMemberRole(params.id, memberUpdateSchema.parse(await readJson(request))),
);
