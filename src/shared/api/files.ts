import { resolveFileUrl } from '../format';
import { apiClient } from './client';
import { ApiError } from './errors';

/**
 * Fetches a protected backend file (`/api/v1/files/:filename`) with the
 * Authorization header via `apiClient` and returns a Blob object URL.
 * Callers must revoke the returned URL on unmount with `revokeObjectUrl`.
 */
export async function fetchProtectedFileUrl(filePath: string): Promise<string> {
  const resolved = resolveFileUrl(filePath);
  if (!resolved) {
    throw new ApiError('NOT_FOUND', 404);
  }

  // Pass baseURL: '' so resolved paths already starting with `/api/v1` are not prefixed twice.
  const response = await apiClient.get<Blob | ArrayBuffer>(resolved, {
    baseURL: '',
    responseType: 'blob',
  });
  const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
  return URL.createObjectURL(blob);
}

export function revokeObjectUrl(url: string | null | undefined): void {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}
