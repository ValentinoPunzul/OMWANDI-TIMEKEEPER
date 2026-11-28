import { describe, expect, it } from 'vitest';
import { canAccessEmployee, timerTeamIds, visibleEmployeeIds, type Viewer } from '@/lib/team';

const employees = [
  { id: 'fm', designation: 'Foreman', department: 'Projects', reportsTo: 'mgr' },
  { id: 'tl', designation: 'Team Leader', department: 'Projects', reportsTo: 'fm' },
  { id: 'a', designation: 'Fitter', department: 'Projects', reportsTo: 'fm' },
  { id: 'b', designation: 'Welder', department: 'Projects', reportsTo: 'tl' },
  { id: 'c', designation: 'Rigger', department: 'Projects', reportsTo: 'other' },
  { id: 'mgr', designation: 'Projects Manager', department: 'Projects', reportsTo: null },
  { id: 'hr', designation: 'HR Officer', department: 'Admin', reportsTo: null },
];

const admin: Viewer = { employeeId: 'mgr', role: 'Administrator', designation: 'Projects Manager' };
const foreman: Viewer = { employeeId: 'fm', role: 'Foreman', designation: 'Foreman' };
const leader: Viewer = { employeeId: 'tl', role: 'Employee', designation: 'Team Leader' };
const worker: Viewer = { employeeId: 'a', role: 'Employee', designation: 'Fitter' };

describe('visibleEmployeeIds', () => {
  it('returns null (everyone) for administrators', () => {
    expect(visibleEmployeeIds(admin, employees)).toBeNull();
  });

  it('gives a foreman self + direct reports + their reports', () => {
    expect([...visibleEmployeeIds(foreman, employees)!].sort()).toEqual(['a', 'b', 'fm', 'tl']);
  });

  it('gives a team leader their reports plus all Projects floor staff', () => {
    expect([...visibleEmployeeIds(leader, employees)!].sort()).toEqual(['a', 'b', 'c', 'tl']);
  });

  it('limits a regular employee to themselves', () => {
    expect([...visibleEmployeeIds(worker, employees)!]).toEqual(['a']);
  });

  it('gives a non-admin with no employee record nobody', () => {
    expect(visibleEmployeeIds({ employeeId: null, role: 'Employee', designation: '' }, employees)!.size).toBe(0);
  });
});

describe('canAccessEmployee', () => {
  it('blocks employees from other people', () => {
    expect(canAccessEmployee(worker, 'b', employees)).toBe(false);
    expect(canAccessEmployee(foreman, 'c', employees)).toBe(false);
    expect(canAccessEmployee(admin, 'hr', employees)).toBe(true);
  });
});

describe('timerTeamIds', () => {
  it('puts the viewer first and drops other foremen and team leaders', () => {
    expect(timerTeamIds(foreman, employees)).toEqual(['fm', 'a', 'b']);
  });
});
