import { z } from 'zod';
import { TIMEKEEPER_ROLES } from '@/lib/types';

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Colour must be a hex value like #1d4ed8');
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD');
const isoDateTime = z.string().datetime({ offset: true });
const trimmed = (max: number) => z.string().trim().max(max);

// ---------------------------------------------------------------- Projects
/** Passthrough keeps Scoro custom fields (e.g. c_vesselname) that the field map writes. */
export const projectInputSchema = z
  .object({
    name: trimmed(200).min(1, 'Project name is required'),
    proj_no: trimmed(50).optional(),
    client: trimmed(200).optional(),
    vessel_name: trimmed(200).optional(),
    budget_hours: z.number().min(0).max(1_000_000).optional(),
    color: hexColor.optional(),
    open_project: z.boolean().optional(),
    status: trimmed(100).optional(),
    project_foreman: trimmed(200).optional(),
  })
  .passthrough();
export const projectUpdateSchema = projectInputSchema.partial();
export type ProjectInput = z.infer<typeof projectInputSchema>;

export interface Project extends ProjectInput {
  id: string;
  scoro_id?: string;
  updated_from_scoro?: string;
  updated_at?: string;
}

// ---------------------------------------------------------------- Time entries
export const startEntrySchema = z.object({
  employee_id: z.string().min(1, 'employee_id is required'),
  project_id: z.string().min(1, 'project_id is required'),
  task: trimmed(200).optional(),
  description: trimmed(1000).optional(),
  start_time: isoDateTime.optional(),
});
export type StartEntryInput = z.infer<typeof startEntrySchema>;

export const stopEntrySchema = z.object({ end_time: isoDateTime.optional() });

export const updateEntrySchema = z
  .object({
    project_id: z.string().min(1),
    task: trimmed(200),
    description: trimmed(1000),
    start_time: isoDateTime,
    end_time: isoDateTime,
  })
  .partial();
export type UpdateEntryInput = z.infer<typeof updateEntrySchema>;

export interface TimeEntry {
  id: string;
  employee_id: string;
  project_id: string;
  task: string;
  description: string;
  start_time: string;
  /** null while the timer is running. */
  end_time: string | null;
  total_hours: number;
  /** Firebase uid of whoever pressed start. */
  created_by: string;
  /** Employee id of whoever pressed start (a foreman starting for a team member). */
  started_by?: string | null;
  updated_at: string;
}

export interface HydratedEntry extends TimeEntry {
  employee_name: string;
  project_name: string;
  /** Name of the foreman/leader who started it for someone else, else null. */
  started_by_name: string | null;
}

export interface EntryPage {
  entries: HydratedEntry[];
  nextCursor: string | null;
}

export const entryListQuerySchema = z.object({
  employeeId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  from: isoDateTime.optional(),
  to: isoDateTime.optional(),
  active: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  /** start_time of the last entry on the previous page. */
  cursor: isoDateTime.optional(),
});
export type EntryListQuery = z.infer<typeof entryListQuerySchema>;

// ---------------------------------------------------------------- Time rules
const rateBucket = z.enum(['normal', 'overtime', 'double']);
export type RateBucket = z.infer<typeof rateBucket>;

export const DEFAULT_TIME_RULES = {
  normalStart: '07:00',
  normalEnd: '17:00',
  fridayEnd: '16:00',
  teaStart: '10:00',
  teaEnd: '10:15',
  lunchStart: '13:00',
  lunchEnd: '14:00',
  afterHoursRate: 'overtime',
  saturdayRate: 'overtime',
  sundayRate: 'double',
  holidayRate: 'double',
  rateNormal: 1,
  rateOvertime: 1.5,
  rateDouble: 2,
} as const;

export const timeRulesSchema = z.object({
  normalStart: hhmm,
  normalEnd: hhmm,
  fridayEnd: hhmm,
  teaStart: hhmm,
  teaEnd: hhmm,
  lunchStart: hhmm,
  lunchEnd: hhmm,
  afterHoursRate: rateBucket,
  saturdayRate: rateBucket,
  sundayRate: rateBucket,
  holidayRate: rateBucket,
  rateNormal: z.number().min(0).max(10),
  rateOvertime: z.number().min(0).max(10),
  rateDouble: z.number().min(0).max(10),
});
export type TimeRules = z.infer<typeof timeRulesSchema>;

/** Fills gaps in stored rules with defaults (stored docs may be partial or older). */
export function withRuleDefaults(stored: unknown): TimeRules {
  const merged = { ...DEFAULT_TIME_RULES, ...(stored && typeof stored === 'object' ? stored : {}) };
  const parsed = timeRulesSchema.safeParse(merged);
  return parsed.success ? parsed.data : { ...DEFAULT_TIME_RULES };
}

// ---------------------------------------------------------------- Holidays
export const holidayInputSchema = z.object({
  date: isoDate,
  name: trimmed(100).default(''),
});
export interface Holiday {
  id: string;
  date: string;
  name: string;
}

// ---------------------------------------------------------------- Members
export const memberUpdateSchema = z.object({
  role: z.enum(TIMEKEEPER_ROLES),
  color: hexColor.optional(),
});

// ---------------------------------------------------------------- Stats
export interface HoursSummary {
  /** Total logged hours per project, across everyone (project-level figure). */
  byProject: Record<string, number>;
  /** Total logged hours per employee, only for people the viewer may see. */
  byEmployee: Record<string, number>;
}

// ---------------------------------------------------------------- Scoro webhook logs
export type WebhookOutcome = 'created' | 'updated' | 'skipped' | 'error';

export interface WebhookLog {
  id: string;
  received_at: string;
  entity_type: string | null;
  fields: string[];
  /** Raw JSON, stored as text (Firestore cannot hold nested arrays). */
  payload: string;
  outcome: WebhookOutcome;
  project_id: string | null;
  message: string;
}
