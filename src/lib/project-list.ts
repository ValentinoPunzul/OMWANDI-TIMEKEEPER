import type { Project } from '@/lib/schemas';

export interface ProjectFilters {
  search: string;
  status: string;
  client: string;
  vessel: string;
  foreman: string;
}

export const EMPTY_PROJECT_FILTERS: ProjectFilters = { search: '', status: '', client: '', vessel: '', foreman: '' };

export type ProjectSortKey = 'proj_no' | 'name' | 'client' | 'status' | 'logged' | 'budget';

/** Scoro has used several status field names over time. */
export function projectStatus(p: Project): string {
  const r = p as Record<string, unknown>;
  return String(r.project_status ?? r.status_name ?? p.status ?? '');
}

export function filterProjects(projects: readonly Project[], f: ProjectFilters): Project[] {
  const q = f.search.trim().toLowerCase();
  return projects.filter(
    (p) =>
      (!q ||
        p.name?.toLowerCase().includes(q) ||
        p.proj_no?.toLowerCase().includes(q) ||
        p.client?.toLowerCase().includes(q)) &&
      (!f.status || projectStatus(p) === f.status) &&
      (!f.client || p.client === f.client) &&
      (!f.vessel || p.vessel_name === f.vessel) &&
      (!f.foreman || p.project_foreman === f.foreman),
  );
}

export function sortProjects(
  projects: readonly Project[],
  key: ProjectSortKey,
  dir: 'asc' | 'desc',
  logged: Record<string, number>,
): Project[] {
  const text = (p: Project): string =>
    key === 'status' ? projectStatus(p) : String((p as Record<string, unknown>)[key] ?? '');
  const sorted = [...projects].sort((a, b) => {
    if (key === 'logged') return (logged[a.id] ?? 0) - (logged[b.id] ?? 0);
    if (key === 'budget') return (a.budget_hours ?? 0) - (b.budget_hours ?? 0);
    return text(a).localeCompare(text(b));
  });
  return dir === 'asc' ? sorted : sorted.reverse();
}

/** Distinct non-empty values for a filter dropdown. */
export function distinctValues(projects: readonly Project[], pick: (p: Project) => string | undefined): string[] {
  return [...new Set(projects.map(pick).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));
}

export type BudgetLevel = 'open' | 'none' | 'ok' | 'warning' | 'over';

/** Old app thresholds: warning from 80% of budget, over at 100%. */
export function budgetLevel(project: Project, loggedHours: number): BudgetLevel {
  if (project.open_project) return 'open';
  const budget = project.budget_hours ?? 0;
  if (budget <= 0) return 'none';
  const pct = (loggedHours / budget) * 100;
  if (pct >= 100) return 'over';
  if (pct >= 80) return 'warning';
  return 'ok';
}
