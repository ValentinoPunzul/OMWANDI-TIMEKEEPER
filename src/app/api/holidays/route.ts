import { apiHandler, readJson } from '@/lib/server/http';
import { addHoliday, listHolidays } from '@/lib/server/settings';
import { holidayInputSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = apiHandler('any', () => listHolidays());

export const POST = apiHandler(
  'admin',
  async ({ request }) => addHoliday(holidayInputSchema.parse(await readJson(request))),
  201,
);
