import { apiHandler } from '@/lib/server/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** The signed-in person's Timekeeper profile and role. */
export const GET = apiHandler('any', async ({ user }) => user);
