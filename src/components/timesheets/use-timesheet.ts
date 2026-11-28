'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useUser } from '@/firebase';
import { apiRequest } from '@/lib/api-client';
import { entriesPath, type EntryFilters } from '@/lib/reports';
import type { EntryPage, HydratedEntry } from '@/lib/schemas';

const PAGE_SIZE = 100;

/** Finished entries for the filters, a page at a time ("Load more"). */
export function useTimesheet(filters: EntryFilters) {
  const { user } = useUser();
  const [entries, setEntries] = useState<HydratedEntry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const { employeeId, projectId, fromDate, toDate } = filters;

  const load = useCallback(
    async (after: string | null) => {
      if (!user) return;
      const id = ++requestId.current;
      setIsLoading(true);
      try {
        const page = await apiRequest<EntryPage>(user, entriesPath({ employeeId, projectId, fromDate, toDate }, PAGE_SIZE, after));
        if (id !== requestId.current) return;
        const finished = page.entries.filter((e) => e.end_time);
        setEntries((prev) => (after ? [...prev, ...finished] : finished));
        setCursor(page.nextCursor);
        setError(null);
      } catch (err) {
        if (id === requestId.current) setError(err instanceof Error ? err.message : 'Failed to load timesheets.');
      } finally {
        if (id === requestId.current) setIsLoading(false);
      }
    },
    [user, employeeId, projectId, fromDate, toDate],
  );

  useEffect(() => {
    void load(null);
  }, [load]);

  return {
    entries,
    isLoading,
    error,
    hasMore: !!cursor,
    loadMore: () => load(cursor),
    reload: () => load(null),
  };
}
