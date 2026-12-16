/**
 * Resolves backend relative file URLs (which already start with `/api/v1`, e.g.
 * `/api/v1/files/abc.png`) against the API origin — never against VITE_API_BASE_URL.
 * In Vite dev proxy mode (when DEV and VITE_API_BASE_URL is relative), keeps the relative
 * path so requests flow through the local proxy without CORS issues.
 * In production builds, always resolves to an absolute URL using VITE_API_ORIGIN
 * (or the origin parsed from an absolute VITE_API_BASE_URL).
 */
export function resolveFileUrl(filePath: string | null | undefined): string | null {
  if (!filePath) {
    return null;
  }
  if (/^https?:\/\//i.test(filePath)) {
    return filePath;
  }

  const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  const normalizedPath = filePath.startsWith('/') ? filePath : `/${filePath}`;

  if (import.meta.env.DEV && baseUrl.startsWith('/')) {
    return normalizedPath;
  }

  const configuredOrigin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/+$/, '');
  if (configuredOrigin) {
    return `${configuredOrigin}${normalizedPath}`;
  }

  if (/^https?:\/\//i.test(baseUrl)) {
    return `${new URL(baseUrl).origin}${normalizedPath}`;
  }

  return normalizedPath;
}
