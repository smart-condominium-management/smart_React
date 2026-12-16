const REFRESH_STORAGE_KEY = 'bete_refresh_token';

// Access token lives strictly in memory (never localStorage/sessionStorage).
let accessToken: string | null = null;
let memoryRefreshFallback: string | null = null;
let devForceExpired = false;

function readSessionStorage(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
  return memoryRefreshFallback;
}

function writeSessionStorage(key: string, value: string | null): void {
  memoryRefreshFallback = value;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (value === null) {
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function getRefreshToken(): string | null {
  return readSessionStorage(REFRESH_STORAGE_KEY);
}

export function setTokens(nextAccessToken: string, nextRefreshToken: string): void {
  accessToken = nextAccessToken;
  devForceExpired = false;
  writeSessionStorage(REFRESH_STORAGE_KEY, nextRefreshToken);
}

export function clearTokens(): void {
  accessToken = null;
  devForceExpired = false;
  writeSessionStorage(REFRESH_STORAGE_KEY, null);
}

/**
 * Dev-only helper to clear the in-memory access token while keeping the refresh token,
 * so single-flight refresh can be exercised against the real backend without mocking.
 */
export function expireAccessTokenForDev(): void {
  if (!import.meta.env.DEV) {
    return;
  }
  accessToken = null;
  devForceExpired = true;
}

export function isDevForceExpired(): boolean {
  return import.meta.env.DEV && devForceExpired;
}

export function clearDevForceExpired(): void {
  devForceExpired = false;
}
