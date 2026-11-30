import type { ApiErrorResponse } from '../types';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: string[];
  readonly payload?: ApiErrorResponse;

  constructor(options: {
    message: string;
    status: number;
    code?: string;
    details?: string[];
    payload?: ApiErrorResponse;
  }) {
    super(options.message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
    this.payload = options.payload;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, 'body' | 'headers'> {
  token?: string;
  institutionId?: string;
  body?: unknown;
  headers?: HeadersInit;
  baseUrl?: string;
}

function resolveApiUrl(path: string, baseUrl?: string): string {
  const origin =
    baseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanOrigin}${cleanPath}`;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  const status = response.status;
  let payload: ApiErrorResponse | undefined;

  try {
    const data: unknown = await response.json();
    if (typeof data === 'object' && data !== null) {
      payload = data as ApiErrorResponse;
    }
  } catch {
    payload = undefined;
  }

  const rawMessage = payload?.message;
  const details = Array.isArray(rawMessage) ? rawMessage : undefined;
  const message = Array.isArray(rawMessage)
    ? rawMessage.join(', ')
    : typeof rawMessage === 'string' && rawMessage.length > 0
      ? rawMessage
      : response.statusText || `Request failed with status ${status}`;

  return new ApiError({
    message,
    status,
    code: payload?.code,
    details,
    payload,
  });
}

export async function apiFetch<TResponse>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<TResponse> {
  const {
    token,
    institutionId,
    body,
    headers: customHeaders,
    baseUrl,
    ...requestInit
  } = options;

  const headers = new Headers(customHeaders);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (institutionId) {
    headers.set('x-institution-id', institutionId);
  }

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (typeof body === 'string' || body instanceof FormData) {
      serializedBody = body;
    } else {
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      serializedBody = JSON.stringify(body);
    }
  }

  const response = await fetch(resolveApiUrl(path, baseUrl), {
    ...requestInit,
    headers,
    body: serializedBody,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  const text = await response.text();
  if (!text) {
    return undefined as TResponse;
  }

  return JSON.parse(text) as TResponse;
}

export interface AuthenticatedApiClient {
  request<TResponse>(
    path: string,
    options?: Omit<ApiFetchOptions, 'token'>,
  ): Promise<TResponse>;
}

export function createAuthenticatedApiClient(config: {
  getToken: () => Promise<string | null>;
  institutionId?: string;
  baseUrl?: string;
}): AuthenticatedApiClient {
  return {
    async request<TResponse>(
      path: string,
      options: Omit<ApiFetchOptions, 'token'> = {},
    ): Promise<TResponse> {
      const token = await config.getToken();
      return apiFetch<TResponse>(path, {
        ...options,
        token: token ?? undefined,
        institutionId: options.institutionId ?? config.institutionId,
        baseUrl: options.baseUrl ?? config.baseUrl,
      });
    },
  };
}
