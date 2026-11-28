/** Synthetic email domain shared with QMS so one employee login works everywhere. */
export const EMPLOYEE_EMAIL_DOMAIN = 'emp.internal';

/** Turns what the user typed into the Firebase Auth email. Real emails pass through. */
export function toLoginEmail(identifier: string): string {
  const value = identifier.trim().toLowerCase();
  if (!value) throw new Error('Enter your employee number.');
  return value.includes('@') ? value : `${value}@${EMPLOYEE_EMAIL_DOMAIN}`;
}

/** Extracts the employee number from a synthetic login email, or null for real emails. */
export function employeeNumberFromEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const [local, domain] = email.toLowerCase().split('@');
  return domain === EMPLOYEE_EMAIL_DOMAIN && local ? local : null;
}

/** Maps Firebase Auth error codes to messages a person can act on. */
export function loginErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Employee number or password is incorrect.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'No connection. Check your network and try again.';
    case 'auth/user-disabled':
      return 'This login has been disabled. Contact your administrator.';
    default:
      return 'Sign-in failed. Please try again.';
  }
}
