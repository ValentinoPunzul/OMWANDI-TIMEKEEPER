'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig } from '@/firebase/config';

/**
 * Initialise the client SDK once. On App Hosting, initializeApp() with no args
 * reads the injected config; locally it throws and we fall back to firebaseConfig.
 */
export function initializeFirebase() {
  if (getApps().length) return getSdks(getApp());

  let app: FirebaseApp;
  try {
    app = initializeApp();
  } catch {
    app = initializeApp(firebaseConfig);
  }
  return getSdks(app);
}

export function getSdks(firebaseApp: FirebaseApp) {
  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore: getFirestore(firebaseApp),
  };
}

export * from './provider';
export * from './client-provider';
