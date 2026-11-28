import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';

/** Headers Scoro (or a proxy) may carry the shared secret in. */
const SECRET_HEADERS = ['x-webhook-secret', 'x-scoro-token'];

const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * Checks the shared secret from a header or the `?token=` query parameter
 * (for when Scoro cannot send custom headers). Fails closed when no secret
 * is configured.
 */
export function isAuthorisedWebhook(request: Request, secret: string | undefined): boolean {
  if (!secret) return false;
  const url = new URL(request.url);
  const candidates = [
    ...SECRET_HEADERS.map((h) => request.headers.get(h)),
    url.searchParams.get('token'),
  ].filter((v): v is string => !!v);
  const expected = digest(secret);
  // Hash both sides so lengths match and comparison is constant-time.
  return candidates.some((c) => timingSafeEqual(digest(c), expected));
}
