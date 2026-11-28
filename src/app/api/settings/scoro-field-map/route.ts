import { apiHandler, readJson } from '@/lib/server/http';
import { getFieldMap, saveFieldMap } from '@/lib/server/scoro';
import { fieldMapSchema } from '@/lib/scoro';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = apiHandler('admin', () => getFieldMap());

export const PUT = apiHandler('admin', async ({ request }) => saveFieldMap(fieldMapSchema.parse(await readJson(request))));
