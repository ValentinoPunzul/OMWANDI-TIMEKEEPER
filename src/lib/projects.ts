import type { Project } from '@/lib/schemas';

type ProjectLike = Pick<Project, 'name' | 'proj_no'>;

/** Non-productive time projects need a reason when a timer starts (old app rule). */
export function isNptProject(project: ProjectLike | null | undefined): boolean {
  if (!project) return false;
  return (
    String(project.proj_no ?? '').toUpperCase() === 'NPT' ||
    String(project.name ?? '').toUpperCase().includes('NPT')
  );
}

export function projectLabel(project: ProjectLike): string {
  return project.proj_no ? `[${project.proj_no}] ${project.name}` : project.name;
}

/**
 * Finds a project from what was typed, in the old app's priority order:
 * exact number, number prefix, name contains, number contains.
 */
export function findProjectMatch<T extends ProjectLike>(projects: readonly T[], typed: string): T | null {
  const value = typed.trim();
  if (!value) return null;
  const q = value.toLowerCase();
  const no = (p: T) => String(p.proj_no ?? '');
  return (
    projects.find((p) => no(p) === value) ??
    projects.find((p) => no(p).toLowerCase().startsWith(q)) ??
    projects.find((p) => (p.name ?? '').toLowerCase().includes(q)) ??
    projects.find((p) => no(p).toLowerCase().includes(q)) ??
    null
  );
}

/** Task / description stored for a new entry. */
export function entryDetailsFor(project: ProjectLike, nptReason: string) {
  if (!isNptProject(project)) return { task: 'Work', description: '' };
  const reason = nptReason.trim();
  return { task: `NPT - ${reason}`, description: reason };
}
