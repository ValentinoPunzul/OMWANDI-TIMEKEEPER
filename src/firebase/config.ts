import type { FirebaseOptions } from 'firebase/app';

/**
 * Public Firebase web config for the shared OMWANDI project (same project as QMS),
 * so one employee login works across the OMWANDI apps.
 *
 * These values are public by design (they identify the project, they do not grant
 * access; Firestore rules do). NEXT_PUBLIC_* env vars override them for local dev.
 * In App Hosting, initializeApp() picks up the config automatically.
 */
export const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyA6pvN8wiGdq5Nqyh2htLW61imyLgbqtPk',
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'studio-9450480546-a2cc7.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'studio-9450480546-a2cc7',
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'studio-9450480546-a2cc7.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '673520992963',
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:673520992963:web:eadd2cd7d120dfe6b71876',
};
