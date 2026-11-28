import { apiHandler } from '@/lib/server/http';
import { toViewer } from '@/lib/server/current-user';
import { stopEntry } from '@/lib/server/entries';
import { stopEntrySchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = { id: string };

export const POST = apiHandler<Params>('any', async ({ request, user, params }) => {
  const body = await request.json().catch(() => ({}));
  const { end_time } = stopEntrySchema.parse(body);
  return stopEntry(toViewer(user), params.id, end_time);
});
