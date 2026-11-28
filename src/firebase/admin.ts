import 'server-only';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

/**
 * Server-only firebase-admin. Credentials come from FIREBASE_SERVICE_ACCOUNT
 * (App Hosting secret), or locally from firebase-service-account.json in the
 * project root (gitignored).
 */
function loadServiceAccount(): Record<string, string> {
  const fromEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (fromEnv) return JSON.parse(fromEnv);

  const localPath = path.join(process.cwd(), 'firebase-service-account.json');
  if (existsSync(localPath)) return JSON.parse(readFileSync(localPath, 'utf8'));

  throw new Error(
    'Missing Firebase admin credentials: set FIREBASE_SERVICE_ACCOUNT or add firebase-service-account.json.',
  );
}

export function getAdminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  return initializeApp({ credential: cert(loadServiceAccount()) });
}

export const adminAuth = () => getAuth(getAdminApp());
export const adminDb = () => getFirestore(getAdminApp());
