import { describe, expect, it } from 'vitest';
import { entryDetailsFor, findProjectMatch, isNptProject, projectLabel } from '@/lib/projects';

const projects = [
  { id: '1', name: 'Hull repairs', proj_no: 'P1001' },
  { id: '2', name: 'Deck painting', proj_no: 'P1002' },
  { id: '3', name: 'NPT - Workshop', proj_no: 'NPT' },
  { id: '4', name: 'Engine overhaul', proj_no: 'X2001' },
];

describe('isNptProject', () => {
  it('matches NPT by number or name', () => {
    expect(isNptProject({ name: 'Anything', proj_no: 'npt' })).toBe(true);
    expect(isNptProject({ name: 'General NPT time' })).toBe(true);
    expect(isNptProject({ name: 'Hull', proj_no: 'P1' })).toBe(false);
    expect(isNptProject(null)).toBe(false);
  });
});

describe('findProjectMatch', () => {
  it('prefers exact number, then prefix, then name, then number contains', () => {
    expect(findProjectMatch(projects, 'P1002')?.id).toBe('2');
    expect(findProjectMatch(projects, 'p10')?.id).toBe('1');
    expect(findProjectMatch(projects, 'paint')?.id).toBe('2');
    expect(findProjectMatch(projects, '2001')?.id).toBe('4');
  });

  it('returns null for empty or unknown input', () => {
    expect(findProjectMatch(projects, '  ')).toBeNull();
    expect(findProjectMatch(projects, 'zzz')).toBeNull();
  });
});

describe('projectLabel / entryDetailsFor', () => {
  it('labels with the project number when present', () => {
    expect(projectLabel(projects[0])).toBe('[P1001] Hull repairs');
    expect(projectLabel({ name: 'Loose' })).toBe('Loose');
  });

  it('records the NPT reason as task and description', () => {
    expect(entryDetailsFor(projects[2], ' Waiting for parts ')).toEqual({
      task: 'NPT - Waiting for parts',
      description: 'Waiting for parts',
    });
    expect(entryDetailsFor(projects[0], 'ignored')).toEqual({ task: 'Work', description: '' });
  });
});
