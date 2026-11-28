import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { CurrentUser } from '@/lib/types';

const verifyIdToken = vi.fn();
vi.mock('@/firebase/admin', () => ({ adminAuth: () => ({ verifyIdToken }) }));

let currentUser: CurrentUser;
vi.mock('@/lib/server/current-user', () => ({ loadCurrentUser: async () => currentUser }));

const { apiHandler, conflict } = await import('@/lib/server/http');

const user = (role: CurrentUser['role'], designation = ''): CurrentUser => ({
  uid: 'u1',
  email: 'om1@emp.internal',
  displayName: 'Test',
  employeeNumber: 'om1',
  employee: null,
  role,
  designation,
});

const call = (handler: ReturnType<typeof apiHandler>, token: string | null = 'tok') =>
  handler(
    new Request('http://localhost/api/x', {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    }),
    { params: {} as never },
  );

describe('apiHandler', () => {
  beforeEach(() => {
    verifyIdToken.mockReset().mockResolvedValue({ uid: 'u1' });
    currentUser = user('Employee');
  });

  it('rejects requests without a token', async () => {
    const res = await call(apiHandler('any', async () => 'ok'), null);
    expect(res.status).toBe(401);
  });

  it('rejects invalid tokens', async () => {
    verifyIdToken.mockRejectedValue(new Error('bad'));
    const res = await call(apiHandler('any', async () => 'ok'));
    expect(res.status).toBe(401);
  });

  it('wraps results in { data }', async () => {
    const res = await call(apiHandler('any', async () => ({ a: 1 })));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { a: 1 } });
  });

  it('enforces admin and manager access', async () => {
    expect((await call(apiHandler('admin', async () => 'ok'))).status).toBe(403);
    expect((await call(apiHandler('manager', async () => 'ok'))).status).toBe(403);

    currentUser = user('Employee', 'Team Leader');
    expect((await call(apiHandler('manager', async () => 'ok'))).status).toBe(200);
    expect((await call(apiHandler('admin', async () => 'ok'))).status).toBe(403);

    currentUser = user('Administrator');
    expect((await call(apiHandler('admin', async () => 'ok'))).status).toBe(200);
  });

  it('maps HttpError and ZodError to JSON errors', async () => {
    const res = await call(apiHandler('any', async () => { throw conflict('Busy'); }));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'Busy' });

    const zodRes = await call(
      apiHandler('any', async () => z.object({ name: z.string() }).parse({})),
    );
    expect(zodRes.status).toBe(400);
    expect((await zodRes.json()).error).toMatch(/^name:/);
  });

  it('hides unexpected errors behind a generic 500', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await call(apiHandler('any', async () => { throw new Error('db exploded'); }));
    expect(res.status).toBe(500);
    expect((await res.json()).error).not.toMatch(/exploded/);
    spy.mockRestore();
  });
});
