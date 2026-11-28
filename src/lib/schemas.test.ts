import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIME_RULES,
  entryListQuerySchema,
  holidayInputSchema,
  projectInputSchema,
  startEntrySchema,
  withRuleDefaults,
} from '@/lib/schemas';

describe('projectInputSchema', () => {
  it('requires a name and keeps Scoro custom fields', () => {
    expect(projectInputSchema.safeParse({}).success).toBe(false);
    const parsed = projectInputSchema.parse({ name: ' Hull ', c_vesselname: 'MV Test' });
    expect(parsed.name).toBe('Hull');
    expect((parsed as Record<string, unknown>).c_vesselname).toBe('MV Test');
  });

  it('rejects a bad colour', () => {
    expect(projectInputSchema.safeParse({ name: 'x', color: 'blue' }).success).toBe(false);
  });
});

describe('startEntrySchema', () => {
  it('requires employee and project', () => {
    expect(startEntrySchema.safeParse({ employee_id: 'a' }).success).toBe(false);
    expect(startEntrySchema.safeParse({ employee_id: 'a', project_id: 'p' }).success).toBe(true);
  });
});

describe('entryListQuerySchema', () => {
  it('defaults and bounds the limit', () => {
    expect(entryListQuerySchema.parse({}).limit).toBe(100);
    expect(entryListQuerySchema.safeParse({ limit: '9999' }).success).toBe(false);
  });
});

describe('holidayInputSchema', () => {
  it('needs a YYYY-MM-DD date', () => {
    expect(holidayInputSchema.safeParse({ date: '25/12/2026' }).success).toBe(false);
    expect(holidayInputSchema.parse({ date: '2026-12-25' }).name).toBe('');
  });
});

describe('withRuleDefaults', () => {
  it('fills missing rules from defaults', () => {
    expect(withRuleDefaults({ fridayEnd: '15:00' })).toEqual({ ...DEFAULT_TIME_RULES, fridayEnd: '15:00' });
  });

  it('falls back to defaults when stored rules are invalid', () => {
    expect(withRuleDefaults({ normalStart: 'late' })).toEqual(DEFAULT_TIME_RULES);
    expect(withRuleDefaults(null)).toEqual(DEFAULT_TIME_RULES);
  });
});
