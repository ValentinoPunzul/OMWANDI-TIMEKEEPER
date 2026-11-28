'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { signInWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth';
import { useFirebase } from '@/firebase';
import { loginErrorMessage, toLoginEmail } from '@/lib/auth';
import { loadCurrentUser } from '@/lib/profile';
import type { CurrentUser } from '@/lib/types';

interface TimekeeperContextValue {
  currentUser: CurrentUser | null;
  isLoading: boolean;
  profileError: string | null;
  signIn: (employeeNumber: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Fresh Firebase ID token for calling our route handlers. */
  getIdToken: () => Promise<string | null>;
}

const TimekeeperContext = createContext<TimekeeperContextValue | undefined>(undefined);

export function TimekeeperProvider({ children }: { children: ReactNode }) {
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setCurrentUser(null);
      setProfileError(null);
      return;
    }
    let cancelled = false;
    setIsProfileLoading(true);
    loadCurrentUser(firestore, user)
      .then((profile) => {
        if (!cancelled) {
          setCurrentUser(profile);
          setProfileError(null);
        }
      })
      .catch((err: unknown) => {
        console.error('Failed to load profile', err);
        if (!cancelled) setProfileError('Could not load your profile. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setIsProfileLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [firestore, user]);

  const signIn = useCallback(
    async (employeeNumber: string, password: string) => {
      const email = toLoginEmail(employeeNumber);
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (err) {
        throw new Error(loginErrorMessage((err as { code?: string }).code));
      }
    },
    [auth],
  );

  const signOut = useCallback(() => firebaseSignOut(auth), [auth]);
  const getIdToken = useCallback(async () => (auth.currentUser ? auth.currentUser.getIdToken() : null), [auth]);

  const value = useMemo(
    () => ({
      currentUser,
      isLoading: isUserLoading || isProfileLoading || (!!user && !currentUser && !profileError),
      profileError,
      signIn,
      signOut,
      getIdToken,
    }),
    [currentUser, isUserLoading, isProfileLoading, user, profileError, signIn, signOut, getIdToken],
  );

  return <TimekeeperContext.Provider value={value}>{children}</TimekeeperContext.Provider>;
}

export function useTimekeeper(): TimekeeperContextValue {
  const ctx = useContext(TimekeeperContext);
  if (!ctx) throw new Error('useTimekeeper must be used within a TimekeeperProvider.');
  return ctx;
}
