import 'server-only';
import { adminAuth } from '@/firebase/admin';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Verifies the Firebase ID token in `Authorization: Bearer <token>` and returns its claims. */
export async function requireUser(request: Request) {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Unauthorized');
  try {
    return await adminAuth().verifyIdToken(token);
  } catch {
    throw new HttpError(401, 'Unauthorized');
  }
}
