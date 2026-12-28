import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { getLanguage } from '../../i18n/translator';
import { ApiError, parseApiError } from './errors';
import { LoginResponseSchema, type LoginResponse } from './schemas';
import { trackRequestEnd, trackRequestStart } from './serverStatus';
import {
  clearDevForceExpired,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isDevForceExpired,
  setTokens,
} from './tokens';
import { validateBoundary } from './unwrapList';

export const REQUEST_TIMEOUT_MS = 60_000;

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface TrackedRequestConfig extends InternalAxiosRequestConfig {
  _requestId?: symbol;
  _retriedAfterRefresh?: boolean;
  _retriedNetwork?: boolean;
  _sentAccessToken?: string | null;
  _sentWithoutTokenInDev?: boolean;
}

export interface AuthEventHandlers {
  onLogout?: (reason: 'UNAUTHORIZED' | 'REFRESH_FAILED') => void;
  onPasswordChangeRequired?: () => void;
  onTokensRefreshed?: (newAccessToken: string) => void;
}

let authHandlers: AuthEventHandlers = {};

export function registerAuthHandlers(handlers: AuthEventHandlers): void {
  authHandlers = handlers;
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'X-Client-App': 'react-web',
  },
});

// Separate raw instance for POST /auth/refresh so refresh never re-enters apiClient interceptors.
const refreshHttp = axios.create({
  baseURL: BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    'X-Client-App': 'react-web',
  },
});

refreshHttp.interceptors.request.use((config) => {
  config.headers.set('Accept-Language', getLanguage());
  return config;
});

let refreshPromise: Promise<LoginResponse> | null = null;

/**
 * Module-level single-flight token refresh. Parallel callers and React StrictMode
 * double-mounts share the exact same promise so the refresh token is never sent twice.
 */
export function refreshSessionSingleFlight(): Promise<LoginResponse> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const currentRefreshToken = getRefreshToken();
    if (!currentRefreshToken) {
      throw new ApiError('UNAUTHORIZED', 401);
    }

    const requestId = trackRequestStart();
    try {
      const response = await refreshHttp.post('/auth/refresh', {
        refreshToken: currentRefreshToken,
      });
      const validated = validateBoundary('POST /auth/refresh', LoginResponseSchema, response.data);
      // Persist rotated refresh token BEFORE resolving so no retry can reuse the old one.
      setTokens(validated.accessToken, validated.refreshToken);
      clearDevForceExpired();
      authHandlers.onTokensRefreshed?.(validated.accessToken);
      return validated;
    } catch (err) {
      clearTokens();
      authHandlers.onLogout?.('REFRESH_FAILED');
      throw parseApiError(err);
    } finally {
      trackRequestEnd(requestId);
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function performSingleFlightRefresh(): Promise<string> {
  const result = await refreshSessionSingleFlight();
  return result.accessToken;
}

apiClient.interceptors.request.use((config) => {
  const tracked = config as TrackedRequestConfig;
  tracked.headers.set('X-Client-App', 'react-web');
  tracked.headers.set('Accept-Language', getLanguage());

  const token = getAccessToken();
  tracked._sentAccessToken = token;
  tracked._sentWithoutTokenInDev = !token && isDevForceExpired();
  if (token) {
    tracked.headers.set('Authorization', `Bearer ${token}`);
  }

  tracked._requestId = trackRequestStart();
  return tracked;
});

function isRetryableGetNetworkError(error: AxiosError, config: TrackedRequestConfig): boolean {
  const method = config.method?.toUpperCase();
  if (method !== 'GET') {
    return false;
  }
  if (config._retriedNetwork) {
    return false;
  }
  return !error.response && error.code !== 'ECONNABORTED';
}

apiClient.interceptors.response.use(
  (response) => {
    const config = response.config as TrackedRequestConfig;
    trackRequestEnd(config._requestId);
    return response;
  },
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || !error.config) {
      throw parseApiError(error);
    }

    const config = error.config as TrackedRequestConfig;
    trackRequestEnd(config._requestId);

    // Retry GET once on network errors only; never auto-retry POST/PATCH/DELETE.
    if (isRetryableGetNetworkError(error, config)) {
      config._retriedNetwork = true;
      return apiClient.request(config);
    }

    // When responseType is 'blob' (or 'arraybuffer'), error payloads arrive as binary;
    // decode JSON error bodies so TOKEN_EXPIRED / error.code still parse accurately.
    if (error.response?.data) {
      if (typeof Blob !== 'undefined' && error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          error.response.data = JSON.parse(text);
        } catch {
          // Non-JSON blob error body; status fallback in parseApiError handles it.
        }
      } else if (error.response.data instanceof Uint8Array) {
        try {
          const text = new TextDecoder().decode(error.response.data);
          error.response.data = JSON.parse(text);
        } catch {
          // Non-JSON binary error body
        }
      }
    }

    const parsedError = parseApiError(error);

    const shouldRefresh =
      parsedError.status === 401 &&
      !config._retriedAfterRefresh &&
      (parsedError.code === 'TOKEN_EXPIRED' ||
        (parsedError.code === 'UNAUTHORIZED' &&
          Boolean(config._sentWithoutTokenInDev) &&
          Boolean(getRefreshToken())));

    if (shouldRefresh) {
      config._retriedAfterRefresh = true;
      const currentAccessToken = getAccessToken();
      const newAccessToken =
        currentAccessToken && currentAccessToken !== config._sentAccessToken
          ? currentAccessToken
          : await performSingleFlightRefresh();
      config.headers.set('Authorization', `Bearer ${newAccessToken}`);
      return apiClient.request(config);
    }

    if (parsedError.status === 401 && parsedError.code === 'UNAUTHORIZED') {
      clearTokens();
      authHandlers.onLogout?.('UNAUTHORIZED');
    } else if (parsedError.status === 403 && parsedError.code === 'PASSWORD_CHANGE_REQUIRED') {
      authHandlers.onPasswordChangeRequired?.();
    }

    throw parsedError;
  },
);

export function withIdempotencyKey(key?: string): AxiosRequestConfig {
  const generated =
    key ??
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
  return {
    headers: {
      'Idempotency-Key': generated,
    },
  };
}
