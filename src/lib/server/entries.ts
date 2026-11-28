import 'server-only';
import type { Query } from 'firebase-admin/firestore';
import { adminDb } from '@/firebase/admin';
import { TK_COLLECTIONS } from '@/lib/collections';
import { computeTotalHours, isActiveEntry, validateEntryTimes } from '@/lib/entries';
import { badRequest, conflict, forbidden, notFound } from '@/lib/server/http';
import { listTeamEmployees } from '@/lib/server/employees';
import { getProject, listProjects } from '@/lib/server/projects';
import { canAccessEmployee, visibleEmployeeIds, type Viewer } from '@/lib/team';
import { isManager } from '@/lib/permissions';
import { isNptProject } from '@/lib/projects';
import type {
  EntryPage,
  HydratedEntry,
  EntryListQuery,
  StartEntryInput,
  TimeEntry,
  UpdateEntryInput,
} from '@/lib/schemas';

/** Firestore allows up to 30 values in an `in` filter. */
const IN_CHUNK = 30;

const col = () => adminDb().collection(TK_COLLECTIONS.timeEntries);


function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const toEntry = (d: FirebaseFirestore.QueryDocumentSnapshot | FirebaseFirestore.DocumentSnapshot) =>
  ({ ...(d.data() as Omit<TimeEntry, 'id'>), id: d.id }) as TimeEntry;

async function getEntryOrThrow(id: string): Promise<TimeEntry> {
  const snap = await col().doc(id).get();
  if (!snap.exists) throw notFound('Time entry not found.');
  return toEntry(snap);
}

async function assertAccess(viewer: Viewer, employeeId: string) {
  const employees = await listTeamEmployees();
  if (!canAccessEmployee(viewer, employeeId, employees)) throw forbidden();
  return employees;
}

/**
 * Lists entries the viewer may see, newest first, paginated by start_time.
 * Needs composite indexes (see firestore.indexes.json) for the employee and
 * project filters.
 */
export async function listEntries(viewer: Viewer, query: EntryListQuery): Promise<EntryPage> {
  const [employees, projects] = await Promise.all([listTeamEmployees(), listProjects()]);

  let ids = visibleEmployeeIds(viewer, employees);
  if (query.employeeId) {
    if (ids && !ids.has(query.employeeId)) throw forbidden();
    ids = new Set([query.employeeId]);
  }
  if (ids && ids.size === 0) return { entries: [], nextCursor: null };

  const active = query.active === 'true';
  const build = (employeeIds: string[] | null): Query => {
    let q: Query = col();
    if (employeeIds) q = q.where('employee_id', 'in', employeeIds);
    if (active) return q.where('end_time', '==', null);
    if (!employeeIds && query.projectId) q = q.where('project_id', '==', query.projectId);
    if (query.from) q = q.where('start_time', '>=', query.from);
    if (query.to) q = q.where('start_time', '<=', query.to);
    q = q.orderBy('start_time', 'desc');
    if (query.cursor) q = q.startAfter(query.cursor);
    return q.limit(query.limit);
  };

  const queries = ids ? chunk([...ids], IN_CHUNK).map((c) => build(c)) : [build(null)];
  const snaps = await Promise.all(queries.map((q) => q.get()));

  let entries = snaps
    .flatMap((s) => s.docs.map(toEntry))
    .sort((a, b) => b.start_time.localeCompare(a.start_time));
  if (query.projectId) entries = entries.filter((e) => e.project_id === query.projectId);
  if (!active) entries = entries.slice(0, query.limit);

  const names = new Map(employees.map((e) => [e.id, e.name]));
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  const hydrated = entries.map((e) => ({
    ...e,
    employee_name: names.get(e.employee_id) ?? 'Unknown',
    project_name: projectNames.get(e.project_id) ?? 'Internal',
    started_by_name: e.started_by && e.started_by !== e.employee_id ? names.get(e.started_by) ?? null : null,
  }));

  const fetchedFull = snaps.some((s) => s.size === query.limit);
  const last = hydrated[hydrated.length - 1];
  return { entries: hydrated, nextCursor: !active && fetchedFull && last ? last.start_time : null };
}

/** Starts a timer. One active timer per employee, enforced in a transaction. */
export async function startEntry(viewer: Viewer, createdBy: string, input: StartEntryInput): Promise<TimeEntry> {
  await assertAccess(viewer, input.employee_id);
  const project = await getProject(input.project_id);
  if (!project) throw badRequest('Project not found.');
  if (isNptProject(project) && !input.description?.trim()) throw badRequest('Enter a reason for NPT.');

  const now = new Date().toISOString();
  const ref = col().doc();
  const entry: Omit<TimeEntry, 'id'> = {
    employee_id: input.employee_id,
    project_id: input.project_id,
    task: input.task ?? 'Work',
    description: input.description ?? '',
    start_time: input.start_time ?? now,
    end_time: null,
    total_hours: 0,
    created_by: createdBy,
    started_by: viewer.employeeId,
    updated_at: now,
  };

  await adminDb().runTransaction(async (tx) => {
    const running = await tx.get(
      col().where('employee_id', '==', input.employee_id).where('end_time', '==', null).limit(1),
    );
    if (!running.empty) throw conflict('This employee already has an active timer running.');
    tx.set(ref, entry);
  });
  return { ...entry, id: ref.id };
}

/** Stops a running timer and records its total hours. */
export async function stopEntry(viewer: Viewer, id: string, endTime?: string): Promise<TimeEntry> {
  const entry = await getEntryOrThrow(id);
  await assertAccess(viewer, entry.employee_id);
  if (!isActiveEntry(entry)) throw conflict('This timer has already been stopped.');

  const end = endTime ?? new Date().toISOString();
  const timeError = validateEntryTimes(entry.start_time, end);
  if (timeError) throw badRequest(timeError);

  const update = { end_time: end, total_hours: computeTotalHours(entry.start_time, end), updated_at: new Date().toISOString() };
  await col().doc(id).update(update);
  return { ...entry, ...update };
}

/** Edits a finished entry. Managers only, within their team. */
export async function updateEntry(viewer: Viewer, id: string, input: UpdateEntryInput): Promise<TimeEntry> {
  if (!isManager(viewer)) throw forbidden('Only managers can edit time entries.');
  const entry = await getEntryOrThrow(id);
  await assertAccess(viewer, entry.employee_id);
  if (input.project_id && !(await getProject(input.project_id))) throw badRequest('Project not found.');

  const next = { ...entry, ...input };
  if (input.end_time && !entry.end_time) {
    throw badRequest('Stop the running timer instead of setting its end time.');
  }
  const timeError = validateEntryTimes(next.start_time, next.end_time);
  if (timeError) throw badRequest(timeError);

  const update = {
    ...input,
    total_hours: next.end_time ? computeTotalHours(next.start_time, next.end_time) : 0,
    updated_at: new Date().toISOString(),
  };
  await col().doc(id).update(update);
  return { ...entry, ...update };
}

export async function deleteEntry(viewer: Viewer, id: string): Promise<void> {
  if (!isManager(viewer)) throw forbidden('Only managers can delete time entries.');
  const entry = await getEntryOrThrow(id);
  await assertAccess(viewer, entry.employee_id);
  await col().doc(id).delete();
}
