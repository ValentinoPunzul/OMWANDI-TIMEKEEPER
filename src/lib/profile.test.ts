import { describe, expect, it } from 'vitest';
import { resolveRole } from '@/lib/profile';

describe('resolveRole', () => {
  it('uses the Timekeeper membership role when set', () => {
    expect(resolveRole({ role: 'Foreman' }, 'viewer')).toBe('Foreman');
    expect(resolveRole({ role: 'Employee' }, 'admin')).toBe('Employee');
  });

  it('bootstraps QMS admins as Administrator when no membership exists', () => {
    expect(resolveRole(null, 'admin')).toBe('Administrator');
  });

  it('defaults everyone else to Employee', () => {
    expect(resolveRole(null, 'editor')).toBe('Employee');
    expect(resolveRole(null, undefined)).toBe('Employee');
  });

  it('ignores unknown membership roles', () => {
    expect(resolveRole({ role: 'Superuser' as never }, 'viewer')).toBe('Employee');
  });
});
