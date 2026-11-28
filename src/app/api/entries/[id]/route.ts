import { apiHandler, readJson } from '@/lib/server/http';
import { toViewer } from '@/lib/server/current-user';
import { deleteEntry, updateEntry } from '@/lib/server/entries';
import { updateEntrySchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = { id: string };

export const PUT = apiHandler<Params>('manager', async ({ request, user, params }) =>
  updateEntry(toViewer(user), params.id, updateEntrySchema.parse(await readJson(request))),
);

export const DELETE = apiHandler<Params>('manager', async ({ user, params }) => {
  await deleteEntry(toViewer(user), params.id);
  return { id: params.id };
});
