'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { FirebaseApp } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';
import { onAuthStateChanged, type Auth, type User } from 'firebase/auth';

interface FirebaseContextState {
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
  user: User | null;
  isUserLoading: boolean;
  userError: Error | null;
}

const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

interface FirebaseProviderProps {
  children: ReactNode;
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
}

/** Provides Firebase services plus the live Firebase Auth user. */
export function FirebaseProvider({ children, firebaseApp, firestore, auth }: FirebaseProviderProps) {
  const [authState, setAuthState] = useState<{
    user: User | null;
    isUserLoading: boolean;
    userError: Error | null;
  }>({ user: null, isUserLoading: true, userError: null });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => setAuthState({ user, isUserLoading: false, userError: null }),
      (error) => setAuthState({ user: null, isUserLoading: false, userError: error }),
    );
    return unsubscribe;
  }, [auth]);

  const value = useMemo(
    () => ({ firebaseApp, firestore, auth, ...authState }),
    [firebaseApp, firestore, auth, authState],
  );

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebase(): FirebaseContextState {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error('useFirebase must be used within a FirebaseProvider.');
  return ctx;
}

export const useAuth = () => useFirebase().auth;
export const useFirestore = () => useFirebase().firestore;
export function useUser() {
  const { user, isUserLoading, userError } = useFirebase();
  return { user, isUserLoading, userError };
}
