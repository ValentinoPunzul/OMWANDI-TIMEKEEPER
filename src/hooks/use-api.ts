'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useUser } from '@/firebase';
import { apiRequest } from '@/lib/api-client';

interface ApiState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  reload: () => Promise<void>;
}

/**
 * Loads one of our API routes for the signed-in user. Pass `null` to skip.
 * `refreshMs` re-polls in the background (e.g. so team timers stay current).
 */
export function useApiData<T>(path: string | null, refreshMs?: number): ApiState<T> {
  const { user } = useUser();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(!!path);
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    if (!user || !path) return;
    const id = ++requestId.current;
    try {
      const result = await apiRequest<T>(user, path);
      if (id === requestId.current) {
        setData(result);
        setError(null);
      }
    } catch (err) {
      if (id === requestId.current) setError(err instanceof Error ? err.message : 'Failed to load.');
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, [user, path]);

  useEffect(() => {
    setIsLoading(true);
    void reload();
    if (!refreshMs) return;
    const timer = setInterval(() => void reload(), refreshMs);
    return () => clearInterval(timer);
  }, [reload, refreshMs]);

  return { data, error, isLoading, reload };
}

/** Returns a function that calls an API route with JSON and the user's token. */
export function useApiMutation() {
  const { user } = useUser();
  return useCallback(
    async <T,>(path: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown): Promise<T> => {
      if (!user) throw new Error('You are signed out. Please sign in again.');
      return apiRequest<T>(user, path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
    },
    [user],
  );
}
