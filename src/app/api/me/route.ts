import { NextResponse } from 'next/server';
import { HttpError, requireUser } from '@/lib/server-auth';
import { loadCurrentUser } from '@/lib/current-user.server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Returns the signed-in person's Timekeeper profile and role. */
export async function GET(request: Request) {
  try {
    const token = await requireUser(request);
    const currentUser = await loadCurrentUser(token);
    return NextResponse.json({ data: currentUser });
  } catch (err) {
    if (err instanceof HttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/me failed', err);
    return NextResponse.json({ error: 'Could not load your profile.' }, { status: 500 });
  }
}
