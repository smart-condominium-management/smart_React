const REDIRECT_STORAGE_KEY = 'bete_post_login_redirect';
const BLOCKED_REDIRECT_PREFIXES = ['/login', '/change-password', '/super'];

let memoryRedirectFallback: string | null = null;

function readStorage(): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(REDIRECT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
  return memoryRedirectFallback;
}

function writeStorage(value: string | null): void {
  memoryRedirectFallback = value;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (value === null) {
        window.sessionStorage.removeItem(REDIRECT_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(REDIRECT_STORAGE_KEY, value);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

export function normalizeRememberedPath(rawPath: string | null | undefined): string | null {
  if (!rawPath || typeof rawPath !== 'string' || !rawPath.startsWith('/')) {
    return null;
  }
  if (rawPath === '/' || rawPath.startsWith('/?')) {
    return null;
  }
  for (const prefix of BLOCKED_REDIRECT_PREFIXES) {
    if (
      rawPath === prefix ||
      rawPath.startsWith(`${prefix}/`) ||
      rawPath.startsWith(`${prefix}?`)
    ) {
      return null;
    }
  }
  return rawPath;
}

export function setRememberedDestination(rawPath: string | null | undefined): void {
  const normalized = normalizeRememberedPath(rawPath);
  if (normalized) {
    writeStorage(normalized);
  }
}

export function consumeRememberedDestination(): string | null {
  const value = readStorage();
  writeStorage(null);
  return normalizeRememberedPath(value);
}

export function clearRememberedDestination(): void {
  writeStorage(null);
}
