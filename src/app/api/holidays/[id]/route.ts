import { apiHandler } from '@/lib/server/http';
import { deleteHoliday } from '@/lib/server/settings';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = { id: string };

export const DELETE = apiHandler<Params>('admin', async ({ params }) => {
  await deleteHoliday(params.id);
  return { id: params.id };
});
