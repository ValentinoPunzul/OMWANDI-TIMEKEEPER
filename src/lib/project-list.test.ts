import { describe, expect, it } from 'vitest';
import {
  EMPTY_PROJECT_FILTERS,
  budgetLevel,
  distinctValues,
  filterProjects,
  projectStatus,
  sortProjects,
} from '@/lib/project-list';
import type { Project } from '@/lib/schemas';

const projects: Project[] = [
  { id: 'a', name: 'Hull repairs', proj_no: 'P2', client: 'Namport', vessel_name: 'MV One', status: 'Active', budget_hours: 100 },
  { id: 'b', name: 'Deck paint', proj_no: 'P1', client: 'Ocean Co', project_foreman: 'Elbie', budget_hours: 10 },
  { id: 'c', name: 'Workshop', proj_no: 'NPT', open_project: true, status_name: 'Ongoing' } as Project,
];

describe('filterProjects', () => {
  it('searches name, number and client', () => {
    expect(filterProjects(projects, { ...EMPTY_PROJECT_FILTERS, search: 'namp' }).map((p) => p.id)).toEqual(['a']);
    expect(filterProjects(projects, { ...EMPTY_PROJECT_FILTERS, search: 'p1' }).map((p) => p.id)).toEqual(['b']);
  });

  it('applies dropdown filters together', () => {
    expect(filterProjects(projects, { ...EMPTY_PROJECT_FILTERS, foreman: 'Elbie' }).map((p) => p.id)).toEqual(['b']);
    expect(filterProjects(projects, { ...EMPTY_PROJECT_FILTERS, status: 'Ongoing' }).map((p) => p.id)).toEqual(['c']);
  });
});

describe('sortProjects', () => {
  it('sorts by text fields and numbers in both directions', () => {
    expect(sortProjects(projects, 'proj_no', 'asc', {}).map((p) => p.id)).toEqual(['c', 'b', 'a']);
    expect(sortProjects(projects, 'logged', 'desc', { b: 5, a: 1 }).map((p) => p.id)).toEqual(['b', 'a', 'c']);
  });
});

describe('helpers', () => {
  it('reads status from any Scoro field name', () => {
    expect(projectStatus(projects[2])).toBe('Ongoing');
  });

  it('lists distinct values', () => {
    expect(distinctValues(projects, (p) => p.client)).toEqual(['Namport', 'Ocean Co']);
  });

  it('grades budget use like the old app', () => {
    expect(budgetLevel(projects[2], 999)).toBe('open');
    expect(budgetLevel({ id: 'x', name: 'x' }, 5)).toBe('none');
    expect(budgetLevel(projects[0], 79)).toBe('ok');
    expect(budgetLevel(projects[0], 80)).toBe('warning');
    expect(budgetLevel(projects[1], 10)).toBe('over');
  });
});
