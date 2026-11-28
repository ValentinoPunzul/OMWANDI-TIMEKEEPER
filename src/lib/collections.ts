/**
 * Firestore collection names.
 *
 * Timekeeper shares the QMS Firebase project but must not change QMS (code or
 * Firestore rules). So:
 * - QMS-owned collections (`users`, `employees`) are only READ, never written.
 * - Timekeeper's own collections are prefixed `timekeeper_` so they can never
 *   collide with QMS, and are accessed ONLY server-side via firebase-admin.
 *   QMS rules have no catch-all match, so clients are denied on them by default.
 */
export const QMS_COLLECTIONS = {
  users: 'users',
  employees: 'employees',
} as const;

export const TK_COLLECTIONS = {
  members: 'timekeeper_members',
  projects: 'timekeeper_projects',
  timeEntries: 'timekeeper_time_entries',
  settings: 'timekeeper_settings',
  holidays: 'timekeeper_holidays',
  refData: 'timekeeper_ref',
  webhookLogs: 'timekeeper_webhook_logs',
} as const;
