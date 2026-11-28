import { describe, expect, it } from 'vitest';
import { EMPTY_FIELD_MAP, collectFieldPaths, fieldMapSchema, getScoroValue, mapScoroProject } from '@/lib/scoro';

const payload = {
  entityType: 'project',
  entity: {
    project_id: 4521,
    project_name: 'Hull repairs',
    no: 'P1001',
    company_name: 'Namport',
    status_name: 'In progress',
    duration: '120',
    custom_fields: [
      { id: 'c_vesselname', value: 'MV Test' },
      { id: 'c_foreman', value: 'Elbie Engelbrecht' },
    ],
  },
};

describe('getScoroValue', () => {
  it('reads nested paths and Scoro custom-field lists', () => {
    expect(getScoroValue(payload, 'entity.no')).toBe('P1001');
    expect(getScoroValue(payload, 'entity.custom_fields.c_vesselname')).toBe('MV Test');
    expect(getScoroValue(payload, 'entity.missing.deeper')).toBeUndefined();
  });

  it('does not walk the prototype chain', () => {
    expect(getScoroValue(payload, 'entity.constructor')).toBeUndefined();
    expect(getScoroValue(payload, '__proto__')).toBeUndefined();
  });
});

describe('collectFieldPaths', () => {
  it('lists nested keys and expands custom fields by id', () => {
    const paths = collectFieldPaths(payload);
    expect(paths.has('entity.project_name')).toBe(true);
    expect(paths.has('entity.custom_fields.c_foreman')).toBe(true);
    expect(paths.has('entity.custom_fields')).toBe(false);
  });
});

describe('mapScoroProject', () => {
  it('uses Scoro defaults when nothing is mapped', () => {
    expect(mapScoroProject(payload, EMPTY_FIELD_MAP)).toEqual({
      scoroId: '4521',
      data: { name: 'Hull repairs', proj_no: 'P1001', client: 'Namport', status: 'In progress' },
    });
  });

  it('applies standard and custom mappings', () => {
    const map = fieldMapSchema.parse({
      standard: { budget_hours: 'entity.duration', vessel_name: 'entity.custom_fields.c_vesselname' },
      custom: [{ label: 'Foreman', key: 'project_foreman_name', scoroField: 'entity.custom_fields.c_foreman' }],
    });
    const mapped = mapScoroProject(payload, map)!;
    expect(mapped.data.budget_hours).toBe(120);
    expect(mapped.data.vessel_name).toBe('MV Test');
    expect(mapped.data.project_foreman_name).toBe('Elbie Engelbrecht');
  });

  it('falls back for the id and name', () => {
    expect(mapScoroProject({ id: 7, name: 'Loose' }, EMPTY_FIELD_MAP)).toEqual({ scoroId: '7', data: { name: 'Loose' } });
    expect(mapScoroProject({ entity: { id: 8 } }, EMPTY_FIELD_MAP)?.data.name).toBe('Untitled Project');
  });

  it('returns null without a Scoro id', () => {
    expect(mapScoroProject({ entity: { project_name: 'x' } }, EMPTY_FIELD_MAP)).toBeNull();
    expect(mapScoroProject(null, EMPTY_FIELD_MAP)).toBeNull();
  });

  it('ignores object values and clamps bad budgets', () => {
    const mapped = mapScoroProject(
      { entity: { project_id: 1, project_name: { nested: true }, duration: 'abc' } },
      fieldMapSchema.parse({ standard: { budget_hours: 'entity.duration' } }),
    )!;
    expect(mapped.data.name).toBe('Untitled Project');
    expect(mapped.data.budget_hours).toBe(0);
  });
});

describe('fieldMapSchema', () => {
  it('rejects reserved or unsafe custom keys', () => {
    const bad = (key: string) => fieldMapSchema.safeParse({ custom: [{ label: 'x', key, scoroField: 'a' }] }).success;
    expect(bad('scoro_id')).toBe(false);
    expect(bad('name')).toBe(false);
    expect(bad('__proto__')).toBe(false);
    expect(bad('Vessel Name')).toBe(false);
    expect(bad('c_vessel')).toBe(true);
  });
});
