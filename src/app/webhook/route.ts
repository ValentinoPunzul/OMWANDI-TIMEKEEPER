import { NextResponse } from 'next/server';
import { handleScoroWebhook } from '@/lib/server/scoro';
import { isAuthorisedWebhook } from '@/lib/server/webhook-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Scoro payloads are small; refuse anything unreasonable. */
const MAX_BODY_BYTES = 1_000_000;

/**
 * Scoro webhook. Lives at /webhook because Scoro rejects multi-segment paths.
 * Requires SCORO_WEBHOOK_SECRET via the x-webhook-secret header or ?token=.
 */
export async function POST(request: Request) {
  if (!isAuthorisedWebhook(request, process.env.SCORO_WEBHOOK_SECRET)) {
    return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ status: 'error', message: 'Payload too large' }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    return NextResponse.json({ status: 'error', message: 'Body must be JSON' }, { status: 400 });
  }

  try {
    const log = await handleScoroWebhook(payload);
    return NextResponse.json({ status: 'success', logged: log.id, outcome: log.outcome });
  } catch (err) {
    console.error('[Scoro webhook] failed', err);
    return NextResponse.json({ status: 'error', message: 'Webhook processing failed' }, { status: 500 });
  }
}
