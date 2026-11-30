import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiFetch, createAuthenticatedApiClient } from '../client';

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends Authorization and x-institution-id headers and parses JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok', service: 'aion-api' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const data = await apiFetch<{ status: string; service: string }>(
      '/health',
      {
        baseUrl: 'http://localhost:3000',
        token: 'jwt-token',
        institutionId: 'inst-123',
        method: 'POST',
        body: { ping: true },
      },
    );

    expect(data).toEqual({ status: 'ok', service: 'aion-api' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3000/health');
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer jwt-token');
    expect(headers.get('x-institution-id')).toBe('inst-123');
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ ping: true }));
  });

  it('returns undefined on 204 No Content', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiFetch<void>('/items/1', {
      baseUrl: 'http://localhost:3000',
      method: 'DELETE',
    });

    expect(result).toBeUndefined();
  });

  it('throws normalized ApiError on error responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          statusCode: 400,
          error: 'Bad Request',
          message: ['title must be a string'],
          code: 'VALIDATION_ERROR',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiFetch('/courses', { baseUrl: 'http://localhost:3000' }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'title must be a string',
      details: ['title must be a string'],
    } satisfies Partial<ApiError>);
  });

  it('createAuthenticatedApiClient attaches token from getToken and default institutionId', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'inst-1', name: 'Alpha' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = createAuthenticatedApiClient({
      baseUrl: 'http://localhost:3000',
      getToken: async () => 'clerk-session-token',
      institutionId: 'inst-1',
    });

    await client.request('/institutions/current');

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer clerk-session-token');
    expect(headers.get('x-institution-id')).toBe('inst-1');
  });
});
