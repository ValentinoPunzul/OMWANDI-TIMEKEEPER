import { z } from 'zod';

/** Project fields the mapper can fill, with the Scoro path used when unmapped. */
export const STANDARD_FIELDS = [
  { key: 'name', label: 'Project name', defaultPath: 'entity.project_name' },
  { key: 'proj_no', label: 'Project number', defaultPath: 'entity.no' },
  { key: 'client', label: 'Client / customer', defaultPath: 'entity.company_name' },
  { key: 'status', label: 'Status', defaultPath: 'entity.status_name' },
  { key: 'budget_hours', label: 'Budget hours', defaultPath: null },
  { key: 'vessel_name', label: 'Vessel name', defaultPath: null },
] as const;
export type StandardFieldKey = (typeof STANDARD_FIELDS)[number]['key'];

/** Project fields Scoro must never overwrite through a custom mapping. */
const RESERVED_KEYS = new Set([
  'id',
  'scoro_id',
  'updated_from_scoro',
  'updated_at',
  'color',
  'open_project',
  ...STANDARD_FIELDS.map((f) => f.key),
]);

const fieldPath = z.string().trim().max(200);

export const fieldMapSchema = z.object({
  standard: z.record(z.enum(STANDARD_FIELDS.map((f) => f.key) as [StandardFieldKey, ...StandardFieldKey[]]), fieldPath).default({}),
  custom: z
    .array(
      z.object({
        label: z.string().trim().min(1, 'Custom field label is required').max(60),
        key: z
          .string()
          .trim()
          .regex(/^[a-z][a-z0-9_]{0,40}$/, 'Custom field keys use lowercase letters, numbers and _')
          .refine((k) => !RESERVED_KEYS.has(k), 'That key is reserved'),
        scoroField: fieldPath.default(''),
      }),
    )
    .max(30)
    .default([]),
});
export type ScoroFieldMap = z.infer<typeof fieldMapSchema>;
export const EMPTY_FIELD_MAP: ScoroFieldMap = { standard: {}, custom: [] };

type Json = unknown;

const isIdValueList = (v: Json): v is { id: unknown; value?: unknown }[] =>
  Array.isArray(v) && v.length > 0 && typeof v[0] === 'object' && v[0] !== null && 'id' in v[0];

/**
 * Reads a dotted path from a Scoro payload. Arrays of `{ id, value }` (Scoro
 * custom fields) are indexed by id, e.g. `entity.custom_fields.c_vesselname`.
 */
export function getScoroValue(payload: Json, path: string): unknown {
  if (!path) return undefined;
  let cur: Json = payload;
  for (const part of path.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    if (isIdValueList(cur)) cur = cur.find((i) => String(i.id) === part)?.value;
    else if (typeof cur === 'object') cur = Object.prototype.hasOwnProperty.call(cur, part) ? (cur as Record<string, Json>)[part] : undefined;
    else return undefined;
  }
  return cur;
}

/** Every mappable path in a payload (custom-field lists expand to their ids). */
export function collectFieldPaths(payload: Json, prefix = '', out: Set<string> = new Set()): Set<string> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return out;
  for (const [k, v] of Object.entries(payload)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (isIdValueList(v)) {
      v.forEach((item) => item.id !== undefined && item.id !== null && out.add(`${key}.${String(item.id)}`));
    } else {
      out.add(key);
      if (v && typeof v === 'object' && !Array.isArray(v)) collectFieldPaths(v, key, out);
    }
  }
  return out;
}

export interface MappedProject {
  scoroId: string;
  data: Record<string, string | number>;
}

const MAX_TEXT = 200;
const text = (v: unknown) => String(v).slice(0, MAX_TEXT);

/**
 * Turns a Scoro webhook payload into project fields using the saved map
 * (ported from the old webhook). Returns null when no Scoro id is present.
 */
export function mapScoroProject(payload: Json, map: ScoroFieldMap): MappedProject | null {
  const rawId =
    getScoroValue(payload, 'entity.project_id') ??
    getScoroValue(payload, 'entityId') ??
    getScoroValue(payload, 'entity.id') ??
    getScoroValue(payload, 'id');
  if (rawId === undefined || rawId === null || rawId === '') return null;

  const data: Record<string, string | number> = {};
  for (const field of STANDARD_FIELDS) {
    const path = map.standard[field.key] || field.defaultPath;
    if (!path) continue;
    const value = getScoroValue(payload, path);
    if (value === undefined || value === null || typeof value === 'object') continue;
    if (field.key === 'budget_hours') {
      const n = parseFloat(String(value));
      data.budget_hours = Number.isFinite(n) && n >= 0 ? n : 0;
    } else {
      data[field.key] = text(value);
    }
  }

  for (const cf of map.custom) {
    if (!cf.scoroField) continue;
    const value = getScoroValue(payload, cf.scoroField);
    if (value !== undefined && value !== null && typeof value !== 'object') data[cf.key] = text(value);
  }

  if (!data.name) {
    const fallback = getScoroValue(payload, 'entity.name') ?? getScoroValue(payload, 'name');
    data.name = fallback !== undefined && fallback !== null && typeof fallback !== 'object' ? text(fallback) : 'Untitled Project';
  }

  return { scoroId: String(rawId), data };
}
