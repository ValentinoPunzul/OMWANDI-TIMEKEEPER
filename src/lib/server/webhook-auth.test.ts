import { describe, expect, it } from 'vitest';
import { isAuthorisedWebhook } from '@/lib/server/webhook-auth';

const req = (url: string, headers: Record<string, string> = {}) => new Request(url, { method: 'POST', headers });

describe('isAuthorisedWebhook', () => {
  it('fails closed when no secret is configured', () => {
    expect(isAuthorisedWebhook(req('http://x/webhook?token=abc'), undefined)).toBe(false);
    expect(isAuthorisedWebhook(req('http://x/webhook?token='), '')).toBe(false);
  });

  it('accepts the secret in a header or the token query param', () => {
    expect(isAuthorisedWebhook(req('http://x/webhook', { 'x-webhook-secret': 's3cret' }), 's3cret')).toBe(true);
    expect(isAuthorisedWebhook(req('http://x/webhook', { 'x-scoro-token': 's3cret' }), 's3cret')).toBe(true);
    expect(isAuthorisedWebhook(req('http://x/webhook?token=s3cret'), 's3cret')).toBe(true);
  });

  it('rejects missing or wrong secrets', () => {
    expect(isAuthorisedWebhook(req('http://x/webhook'), 's3cret')).toBe(false);
    expect(isAuthorisedWebhook(req('http://x/webhook?token=nope'), 's3cret')).toBe(false);
    expect(isAuthorisedWebhook(req('http://x/webhook', { 'x-webhook-secret': 's3cre' }), 's3cret')).toBe(false);
  });
});
