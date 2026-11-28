import { describe, expect, it } from 'vitest';
import {
  ALL_VIEWS,
  allowedViews,
  canView,
  defaultView,
  isManager,
  isTeamLeader,
  viewForPath,
} from '@/lib/permissions';

describe('permissions', () => {
  it('gives administrators every view and lands them on the dashboard', () => {
    const admin = { role: 'Administrator' as const, designation: 'Manager' };
    expect(allowedViews(admin)).toEqual(ALL_VIEWS);
    expect(defaultView(admin)).toBe('dashboard');
  });

  it('gives foremen every view but lands them on the timer', () => {
    const foreman = { role: 'Foreman' as const };
    expect(allowedViews(foreman)).toEqual(ALL_VIEWS);
    expect(defaultView(foreman)).toBe('timer');
  });

  it('treats a Team Leader designation as a manager even with the Employee role', () => {
    const tl = { role: 'Employee' as const, designation: 'Welding Team Leader' };
    expect(isTeamLeader(tl)).toBe(true);
    expect(isManager(tl)).toBe(true);
    expect(canView(tl, 'settings')).toBe(true);
  });

  it('treats a foreman designation as a manager', () => {
    expect(isManager({ role: 'Employee', designation: 'Assistant Foreman' })).toBe(true);
  });

  it('limits regular employees to timer and projects', () => {
    const emp = { role: 'Employee' as const, designation: 'Fitter' };
    expect(allowedViews(emp)).toEqual(['timer', 'projects']);
    expect(canView(emp, 'dashboard')).toBe(false);
    expect(canView(emp, 'team')).toBe(false);
    expect(defaultView(emp)).toBe('timer');
  });

  it('maps paths to views', () => {
    expect(viewForPath('/')).toBe('dashboard');
    expect(viewForPath('/timesheets')).toBe('timesheets');
    expect(viewForPath('/settings/holidays')).toBe('settings');
    expect(viewForPath('/login')).toBeNull();
  });
});
