import { apiHandler, readJson } from '@/lib/server/http';
import { getTimeRules, saveTimeRules } from '@/lib/server/settings';
import { timeRulesSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = apiHandler('any', () => getTimeRules());

export const PUT = apiHandler('admin', async ({ request }) =>
  saveTimeRules(timeRulesSchema.parse(await readJson(request))),
);
