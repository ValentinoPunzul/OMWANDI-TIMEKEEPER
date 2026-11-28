import { describe, expect, it } from 'vitest';
import { employeeNumberFromEmail, loginErrorMessage, toLoginEmail } from '@/lib/auth';

describe('toLoginEmail', () => {
  it('builds the shared synthetic email from an employee number', () => {
    expect(toLoginEmail(' OM123 ')).toBe('om123@emp.internal');
  });

  it('passes real emails through, lowercased', () => {
    expect(toLoginEmail('Admin@Omwandi.com')).toBe('admin@omwandi.com');
  });

  it('rejects empty input', () => {
    expect(() => toLoginEmail('  ')).toThrow();
  });
});

describe('employeeNumberFromEmail', () => {
  it('extracts the number from a synthetic email', () => {
    expect(employeeNumberFromEmail('om123@emp.internal')).toBe('om123');
  });

  it('returns null for real emails and empty input', () => {
    expect(employeeNumberFromEmail('a@omwandi.com')).toBeNull();
    expect(employeeNumberFromEmail(null)).toBeNull();
  });
});

describe('loginErrorMessage', () => {
  it('hides whether the account exists', () => {
    expect(loginErrorMessage('auth/user-not-found')).toBe(loginErrorMessage('auth/wrong-password'));
  });

  it('has a fallback', () => {
    expect(loginErrorMessage(undefined)).toMatch(/failed/i);
  });
});
