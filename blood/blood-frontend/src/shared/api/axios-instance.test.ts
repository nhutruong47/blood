import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  AXIOS_INSTANCE,
  customInstance,
  clearStoredSession,
  TOKEN_STORAGE_KEY,
  REFRESH_TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '@/shared/api/axios-instance';
import { installFakeAdapter, clearFakeAdapter, apiBody, type FakeAdapter } from '@/test/fake-adapter';

/**
 * These tests exercise the REAL interceptors registered in axios-instance.ts against a fake
 * transport, so a regression in the 401 -> refresh -> retry path fails here rather than only in a
 * browser. The module-level `refreshInFlight` promise is shared across the file, which is exactly
 * what the "single in-flight refresh" cases assert.
 */
describe('axios-instance interceptors', () => {
  let adapter: FakeAdapter;

  afterEach(() => {
    clearFakeAdapter();
    clearStoredSession();
    vi.useRealTimers();
  });

  beforeEach(() => {
    localStorage.clear();
  });

  it('attaches the stored access token as a Bearer header', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'access-1');
    adapter = installFakeAdapter(() => ({ status: 200, data: apiBody({ ok: true }) }));

    await AXIOS_INSTANCE.get('/api/me');

    expect(adapter.calls).toHaveLength(1);
    expect(adapter.calls[0].headers.Authorization).toBe('Bearer access-1');
  });

  it('omits the Authorization header when no token is stored', async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: apiBody({ ok: true }) }));

    await AXIOS_INSTANCE.get('/api/me');

    expect(adapter.calls[0].headers.Authorization).toBeUndefined();
  });

  it('refreshes on 401 and replays the original request with the new token', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'stale-token');
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'refresh-1');

    adapter = installFakeAdapter((config) => {
      if (config.url?.includes('/api/refresh')) {
        return {
          status: 200,
          data: apiBody({ accessToken: 'fresh-token', refreshToken: 'refresh-2' }),
        };
      }
      // First attempt with the stale token fails, the replayed attempt succeeds.
      if (config.headers.Authorization === 'Bearer stale-token') {
        return { status: 401, data: { message: 'expired' } };
      }
      return { status: 200, data: apiBody({ id: 7 }) };
    });

    const response = await AXIOS_INSTANCE.get('/api/me');

    // The original request was replayed with the refreshed token.
    expect(response.status).toBe(200);
    expect(adapter.countMatching('/api/me')).toBe(2);
    expect(adapter.countMatching('/api/refresh')).toBe(1);

    const replay = adapter.calls.filter((c) => c.url?.includes('/api/me'))[1];
    expect(replay.headers.Authorization).toBe('Bearer fresh-token');

    // New credentials were persisted, including the rotated refresh token.
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('fresh-token');
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBe('refresh-2');
  });

  it('shares a single in-flight refresh across concurrent 401s', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'stale-token');
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'refresh-1');

    // Hold the refresh call open so all three 401s arrive while it is still in flight.
    let releaseRefresh: () => void = () => {};
    const refreshGate = new Promise<void>((resolve) => {
      releaseRefresh = resolve;
    });

    adapter = installFakeAdapter(async (config) => {
      if (config.url?.includes('/api/refresh')) {
        await refreshGate;
        return { status: 200, data: apiBody({ accessToken: 'fresh-token' }) };
      }
      if (config.headers.Authorization === 'Bearer stale-token') {
        return { status: 401, data: { message: 'expired' } };
      }
      return { status: 200, data: apiBody({ ok: true }) };
    });

    const inFlight = [
      AXIOS_INSTANCE.get('/api/a'),
      AXIOS_INSTANCE.get('/api/b'),
      AXIOS_INSTANCE.get('/api/c'),
    ];

    // Let the three 401s land and join the shared refresh promise.
    await vi.waitFor(() => expect(adapter.countMatching('/api/refresh')).toBe(1));
    releaseRefresh();

    const results = await Promise.all(inFlight);

    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    // Exactly one rotation: a second refresh would be rejected as token reuse by the backend.
    expect(adapter.countMatching('/api/refresh')).toBe(1);
  });

  it('does not refresh the refresh call itself (no infinite loop)', async () => {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'refresh-1');
    adapter = installFakeAdapter(() => ({ status: 401, data: { message: 'nope' } }));

    // A 401 on /api/refresh must reject immediately instead of triggering another refresh.
    await expect(AXIOS_INSTANCE.post('/api/refresh', { refreshToken: 'refresh-1' })).rejects.toThrow();

    expect(adapter.countMatching('/api/refresh')).toBe(1);
  });

  it('clears the stored session when the refresh itself fails', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'stale-token');
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'refresh-1');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ id: 1 }));

    adapter = installFakeAdapter((config) => {
      if (config.url?.includes('/api/refresh')) {
        return { status: 401, data: { message: 'refresh token revoked' } };
      }
      return { status: 401, data: { message: 'expired' } };
    });

    await expect(AXIOS_INSTANCE.get('/api/me')).rejects.toThrow();

    expect(adapter.countMatching('/api/refresh')).toBe(1);
    // The failed refresh wipes every credential so the app cannot keep replaying a dead session.
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
  });

  it('clears the session when a 401 arrives with no refresh token to exchange', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'stale-token');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ id: 1 }));

    adapter = installFakeAdapter(() => ({ status: 401, data: { message: 'expired' } }));

    await expect(AXIOS_INSTANCE.get('/api/me')).rejects.toThrow();

    // No refresh token -> no refresh attempt at all, and the dead session is dropped.
    expect(adapter.countMatching('/api/refresh')).toBe(0);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
  });

  it('does not retry a request twice (guards against a refresh loop)', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'stale-token');
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'refresh-1');

    // Refresh always "succeeds" but the endpoint keeps returning 401.
    adapter = installFakeAdapter((config) => {
      if (config.url?.includes('/api/refresh')) {
        return { status: 200, data: apiBody({ accessToken: 'fresh-token' }) };
      }
      return { status: 401, data: { message: 'still expired' } };
    });

    await expect(AXIOS_INSTANCE.get('/api/me')).rejects.toThrow();

    expect(adapter.countMatching('/api/me')).toBe(2);
    expect(adapter.countMatching('/api/refresh')).toBe(1);
  });

  describe('customInstance unwrapping contract', () => {
    it('resolves to the ApiResponse body, not the AxiosResponse', async () => {
      adapter = installFakeAdapter(() => ({
        status: 200,
        data: apiBody({ accessToken: 'tok' }, 'signed in'),
      }));

      const result = await customInstance<{
        success?: boolean;
        message?: string;
        data?: { accessToken?: string };
      }>({
        url: '/api/login',
        method: 'post',
        body: { email: 'a@b.c', password: 'pw' },
      });

      // The mutator ends with `.then(({ data }) => data)`, so the envelope IS the resolved value.
      // Asserting on `.data.accessToken` is the correct read; `.data.data.accessToken` is the
      // off-by-one that shipped a login bug.
      expect(result.data?.accessToken).toBe('tok');
      expect(result.message).toBe('signed in');
      expect(result).not.toHaveProperty('status');
      expect((result as unknown as { data: { data?: unknown } }).data).not.toHaveProperty('data');
    });

    it('sends an orval `body` as the axios request payload', async () => {
      adapter = installFakeAdapter(() => ({ status: 200, data: apiBody({ ok: true }) }));

      await customInstance({
        url: '/api/login',
        method: 'post',
        body: { email: 'a@b.c', password: 'pw' },
      });

      expect(adapter.calls[0].data).toBe(JSON.stringify({ email: 'a@b.c', password: 'pw' }));
    });
  });
});
