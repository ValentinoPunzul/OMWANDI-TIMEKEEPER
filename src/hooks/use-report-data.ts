'use client';

import { useCallback, useMemo } from 'react';
import { useUser } from '@/firebase';
import { useApiData } from '@/hooks/use-api';
import { apiRequest } from '@/lib/api-client';
import { withRuleDefaults, type EntryPage, type Holiday, type HydratedEntry, type Project, type TimeRules } from '@/lib/schemas';

/** Largest page the API serves, and a cap so an export can't run forever. */
const PAGE_LIMIT = 500;
const MAX_PAGES = 40;

/** Projects, time rules and holidays: what every report needs to classify hours. */
export function useReportData() {
  const projects = useApiData<Project[]>('/api/projects');
  const rules = useApiData<TimeRules>('/api/settings/time-rules');
  const holidays = useApiData<Holiday[]>('/api/holidays');

  const holidaySet = useMemo(() => new Set((holidays.data ?? []).map((h) => h.date)), [holidays.data]);
  const timeRules = useMemo(() => withRuleDefaults(rules.data ?? {}), [rules.data]);

  return {
    projects: projects.data ?? [],
    rules: timeRules,
    holidays: holidaySet,
    isLoading: projects.isLoading || rules.isLoading || holidays.isLoading,
    error: projects.error ?? rules.error ?? holidays.error,
  };
}

/** Fetches every page of entries for a path builder (used for exports and day reports). */
export function useFetchAllEntries() {
  const { user } = useUser();
  return useCallback(
    async (pathFor: (limit: number, cursor: string | null) => string): Promise<{ entries: HydratedEntry[]; truncated: boolean }> => {
      if (!user) throw new Error('You are signed out. Please sign in again.');
      const entries: HydratedEntry[] = [];
      let cursor: string | null = null;
      for (let page = 0; page < MAX_PAGES; page++) {
        const result: EntryPage = await apiRequest<EntryPage>(user, pathFor(PAGE_LIMIT, cursor));
        entries.push(...result.entries);
        if (!result.nextCursor) return { entries, truncated: false };
        cursor = result.nextCursor;
      }
      return { entries, truncated: true };
    },
    [user],
  );
}
