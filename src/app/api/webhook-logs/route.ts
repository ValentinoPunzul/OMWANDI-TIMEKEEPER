import { apiHandler } from '@/lib/server/http';
import { listWebhookLogs } from '@/lib/server/scoro';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Most recent Scoro webhook calls (admin). */
export const GET = apiHandler('admin', () => listWebhookLogs(20));
