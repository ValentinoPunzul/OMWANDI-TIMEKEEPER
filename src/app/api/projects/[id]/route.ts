import { apiHandler, notFound, readJson } from '@/lib/server/http';
import { deleteProject, getProject, updateProject } from '@/lib/server/projects';
import { projectUpdateSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = { id: string };

export const GET = apiHandler<Params>('any', async ({ params }) => {
  const project = await getProject(params.id);
  if (!project) throw notFound('Project not found.');
  return project;
});

export const PUT = apiHandler<Params>('admin', async ({ request, params }) =>
  updateProject(params.id, projectUpdateSchema.parse(await readJson(request))),
);

export const DELETE = apiHandler<Params>('admin', async ({ params }) => {
  await deleteProject(params.id);
  return { id: params.id };
});
