import { apiHandler, readJson } from '@/lib/server/http';
import { createProject, listProjects } from '@/lib/server/projects';
import { projectInputSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = apiHandler('any', () => listProjects());

export const POST = apiHandler(
  'admin',
  async ({ request }) => createProject(projectInputSchema.parse(await readJson(request))),
  201,
);
