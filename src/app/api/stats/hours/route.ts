import { apiHandler } from '@/lib/server/http';
import { toViewer } from '@/lib/server/current-user';
import { hoursSummary } from '@/lib/server/stats';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Logged hours per project (everyone) and per employee (caller's visible team). */
export const GET = apiHandler('any', async ({ user }) => hoursSummary(toViewer(user)));
