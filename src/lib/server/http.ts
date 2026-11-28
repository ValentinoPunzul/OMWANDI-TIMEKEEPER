import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { adminAuth } from '@/firebase/admin';
import { loadCurrentUser } from '@/lib/server/current-user';
import { isAdmin, isManager } from '@/lib/permissions';
import type { CurrentUser } from '@/lib/types';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string) => new HttpError(400, msg);
export const forbidden = (msg = 'You do not have access to this.') => new HttpError(403, msg);
export const notFound = (msg = 'Not found.') => new HttpError(404, msg);
export const conflict = (msg: string) => new HttpError(409, msg);

/** Verifies `Authorization: Bearer <Firebase ID token>`. */
export async function verifyRequest(request: Request) {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Unauthorized');
  try {
    return await adminAuth().verifyIdToken(token);
  } catch {
    throw new HttpError(401, 'Unauthorized');
  }
}

type Access = 'any' | 'manager' | 'admin';

interface HandlerContext<P> {
  request: Request;
  user: CurrentUser;
  params: P;
}

/**
 * Wraps a route handler: verifies the caller, loads their Timekeeper profile,
 * enforces the access level, and maps errors to `{ error }` JSON responses.
 * Successful results are returned as `{ data }`.
 */
export function apiHandler<P = Record<string, never>>(
  access: Access,
  fn: (ctx: HandlerContext<P>) => Promise<unknown>,
  successStatus = 200,
) {
  return async (request: Request, context: { params: P }) => {
    try {
      const token = await verifyRequest(request);
      const user = await loadCurrentUser(token);
      if (access === 'admin' && !isAdmin(user)) throw forbidden('Administrator access required.');
      if (access === 'manager' && !isManager(user)) throw forbidden('Manager access required.');
      const data = await fn({ request, user, params: context.params });
      return NextResponse.json({ data: data ?? null }, { status: successStatus });
    } catch (err) {
      return errorResponse(err, request);
    }
  };
}

export function errorResponse(err: unknown, request: Request) {
  if (err instanceof HttpError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    const where = issue?.path.length ? `${issue.path.join('.')}: ` : '';
    return NextResponse.json({ error: `${where}${issue?.message ?? 'Invalid input'}` }, { status: 400 });
  }
  console.error(`${request.method} ${new URL(request.url).pathname} failed`, err);
  return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
}

/** Parses a JSON body, turning malformed JSON into a 400. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw badRequest('Request body must be valid JSON.');
  }
}
