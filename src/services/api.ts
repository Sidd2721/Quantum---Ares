import type { ApiErrorV1 } from '../types/api.types';

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_GET_RETRIES = 2;
const ACCESS_TOKEN_KEY = 'qa_token';
const REFRESH_TOKEN_KEY = 'qa_refresh_token';
const USER_KEY = 'qa_user';
const GUEST_MODE_KEY = 'qa_guest_mode';

const configuredOrigin = String(import.meta.env.VITE_API_URL || window.location.origin).replace(/\/+$/, '');
const origin = configuredOrigin.replace(/\/api(?:\/v1)?$/, '');
export const API_BASE_URL = `${origin}/api/v1`;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly offline: boolean;

  constructor(message: string, status = 0, code = 'API_ERROR', details?: unknown, offline = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.offline = offline;
  }
}

export const authStorage = {
  get accessToken() {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY) || localStorage.getItem('accessToken');
    if (token && !localStorage.getItem(ACCESS_TOKEN_KEY)) localStorage.setItem(ACCESS_TOKEN_KEY, token);
    return token;
  },
  get refreshToken() {
    const token = localStorage.getItem(REFRESH_TOKEN_KEY) || localStorage.getItem('refreshToken');
    if (token && !localStorage.getItem(REFRESH_TOKEN_KEY)) localStorage.setItem(REFRESH_TOKEN_KEY, token);
    return token;
  },
  set accessToken(value: string | null) {
    if (value) localStorage.setItem(ACCESS_TOKEN_KEY, value);
    else localStorage.removeItem(ACCESS_TOKEN_KEY);
  },
  set refreshToken(value: string | null) {
    if (value) localStorage.setItem(REFRESH_TOKEN_KEY, value);
    else localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
  get user() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw) as unknown; } catch { return null; }
  },
  set user(value: unknown) {
    if (value) localStorage.setItem(USER_KEY, JSON.stringify(value));
    else localStorage.removeItem(USER_KEY);
  },
  get guestMode() {
    return localStorage.getItem(GUEST_MODE_KEY) === 'true';
  },
  set guestMode(value: boolean) {
    if (value) localStorage.setItem(GUEST_MODE_KEY, 'true');
    else localStorage.removeItem(GUEST_MODE_KEY);
  },
  clear() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    // Remove the legacy keys from pre-v1 builds too.
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem(GUEST_MODE_KEY);
  },
};

function sleep(delayMs: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, delayMs);
    signal?.addEventListener('abort', () => {
      window.clearTimeout(timer);
      reject(new DOMException('Request aborted', 'AbortError'));
    }, { once: true });
  });
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

function errorFromPayload(status: number, payload: unknown, fallback: string): ApiError {
  const body = payload as { detail?: unknown; error?: { code?: string; message?: string } } | null;
  const detail = body?.detail;
  const nested = typeof detail === 'object' && detail !== null ? detail as { error?: { code?: string; message?: string }; message?: string } : null;
  const error = body?.error || nested?.error;
  const message = error?.message || nested?.message || (typeof detail === 'string' ? detail : fallback);
  return new ApiError(message, status, error?.code || `HTTP_${status}`, payload);
}

async function refreshAccessToken(signal?: AbortSignal): Promise<string> {
  const refreshToken = authStorage.refreshToken;
  if (!refreshToken) throw new ApiError('Your session has expired. Please sign in again.', 401, 'SESSION_EXPIRED');
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
      signal: controller.signal,
    });
    const payload = await parseBody(response);
    if (!response.ok) throw errorFromPayload(response.status, payload, 'Session refresh failed');
    const data = payload as { access_token?: string; accessToken?: string };
    const accessToken = data.access_token || data.accessToken;
    if (!accessToken) throw new ApiError('Session refresh returned no access token.', 401, 'SESSION_EXPIRED');
    authStorage.accessToken = accessToken;
    return accessToken;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw new ApiError('The session refresh timed out.', 0, 'TIMEOUT', undefined, true);
    throw error;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

let refreshInFlight: Promise<string> | null = null;

export async function request<T>(path: string, init: RequestInit = {}, options: { retry401?: boolean; retryGet?: boolean; responseType?: 'json' | 'blob'; authToken?: string } = {}): Promise<T> {
  const retry401 = options.retry401 !== false;
  const retryGet = options.retryGet !== false && (init.method || 'GET').toUpperCase() === 'GET';
  let attempt = 0;
  let retried401 = false;

  while (true) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const onAbort = () => controller.abort();
    init.signal?.addEventListener('abort', onAbort, { once: true });
    const headers = new Headers(init.headers);
    const token = options.authToken || authStorage.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (!(init.body instanceof FormData) && init.body !== undefined && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

    try {
      const response = await fetch(path.startsWith('http') ? path : `${API_BASE_URL}${path}`, { ...init, headers, signal: controller.signal });
      const payload = options.responseType === 'blob' ? await response.blob() : await parseBody(response);
      const cleanPath = path.split('?')[0];
      const isUnauthenticatedAuthPath = /^\/auth\/(login|register|signup|refresh|clerk)$/.test(cleanPath);
      if (response.status === 401 && retry401 && !retried401 && !isUnauthenticatedAuthPath) {
        retried401 = true;
          refreshInFlight ??= refreshAccessToken(init.signal || undefined).finally(() => { refreshInFlight = null; });
        try {
          await refreshInFlight;
        } catch (refreshError) {
          authStorage.clear();
          window.dispatchEvent(new CustomEvent('qa-auth-expired'));
          throw refreshError;
        }
        continue;
      }
      if (!response.ok) throw errorFromPayload(response.status, payload, 'The request could not be completed.');
      return payload as T;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (init.signal?.aborted) throw new ApiError('Request cancelled.', 0, 'ABORTED');
        throw new ApiError('The request timed out. Check your connection and try again.', 0, 'TIMEOUT', undefined, true);
      }
      if (error instanceof ApiError) {
        if (error.status !== 0 || !retryGet || attempt >= MAX_GET_RETRIES) throw error;
      } else if (!retryGet || attempt >= MAX_GET_RETRIES) {
        throw new ApiError('Unable to reach the QUANTUM-ARES backend.', 0, 'NETWORK_ERROR', error, true);
      }
      await sleep(250 * (2 ** attempt), init.signal || undefined);
      attempt += 1;
    } finally {
      window.clearTimeout(timer);
      init.signal?.removeEventListener('abort', onAbort);
    }
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof Error) return new ApiError(error.message, 0, 'CLIENT_ERROR', error);
  return new ApiError('An unexpected error occurred.', 0, 'UNKNOWN_ERROR', error);
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { method: 'GET', signal }),
  post: <T>(path: string, body?: unknown, signal?: AbortSignal) => request<T>(path, {
    method: 'POST',
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
  }, { retryGet: false }),
  postWithToken: <T>(path: string, token: string, body?: unknown, signal?: AbortSignal) => request<T>(path, {
    method: 'POST',
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
    signal,
  }, { retryGet: false, authToken: token }),
  delete: (path: string, signal?: AbortSignal) => request<void>(path, { method: 'DELETE', signal }, { retryGet: false }),
  download: (path: string, signal?: AbortSignal) => request<Blob>(path, { method: 'GET', signal, headers: { Accept: 'application/pdf' } }, { responseType: 'blob' }),
};

export type ApiErrorShape = ApiErrorV1;
