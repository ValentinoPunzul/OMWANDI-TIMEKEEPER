import { apiHandler, readJson } from '@/lib/server/http';
import { toViewer } from '@/lib/server/current-user';
import { listEntries, startEntry } from '@/lib/server/entries';
import { entryListQuerySchema, startEntrySchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** ?employeeId&projectId&from&to&active=true&limit&cursor */
export const GET = apiHandler('any', async ({ request, user }) => {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  return listEntries(toViewer(user), entryListQuerySchema.parse(params));
});

/** Starts a timer for an employee the caller may manage (or themselves). */
export const POST = apiHandler(
  'any',
  async ({ request, user }) =>
    startEntry(toViewer(user), user.uid, startEntrySchema.parse(await readJson(request))),
  201,
);
