import 'server-only';
import { adminDb } from '@/firebase/admin';
import { TK_COLLECTIONS } from '@/lib/collections';
import { notFound } from '@/lib/server/http';
import type { Project, ProjectInput } from '@/lib/schemas';

const col = () => adminDb().collection(TK_COLLECTIONS.projects);

export async function listProjects(): Promise<Project[]> {
  const snap = await col().get();
  return snap.docs
    .map((d) => ({ ...(d.data() as ProjectInput), id: d.id }))
    .sort((a, b) => (a.proj_no ?? '').localeCompare(b.proj_no ?? '') || a.name.localeCompare(b.name));
}

export async function getProject(id: string): Promise<Project | null> {
  const snap = await col().doc(id).get();
  return snap.exists ? { ...(snap.data() as ProjectInput), id: snap.id } : null;
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const ref = col().doc();
  const project = { color: '#1d4ed8', ...input, updated_at: new Date().toISOString() };
  await ref.set(project);
  return { ...project, id: ref.id };
}

/** Returns the full updated project so client state stays consistent. */
export async function updateProject(id: string, input: Partial<ProjectInput>): Promise<Project> {
  const ref = col().doc(id);
  if (!(await ref.get()).exists) throw notFound('Project not found.');
  await ref.update({ ...input, updated_at: new Date().toISOString() });
  return (await getProject(id))!;
}

/** Time entries are kept for historical reporting, as in the old app. */
export async function deleteProject(id: string): Promise<void> {
  const ref = col().doc(id);
  if (!(await ref.get()).exists) throw notFound('Project not found.');
  await ref.delete();
}
