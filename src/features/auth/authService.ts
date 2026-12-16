import {
  ApiError,
  apiClient,
  AuthUserSchema,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  LoginResponseSchema,
  refreshSessionSingleFlight,
  setTokens,
  validateBoundary,
  type AuthUser,
  type LoginResponse,
} from '../../shared/api';
import { ERROR_CODES, ROLES, type Role } from '../../shared/enums';
import { connectSessionSocket, disconnectSessionSocket } from '../../shared/realtime';
import { clearRememberedDestination, normalizeRememberedPath } from './rememberedDestination';

export const CONDO_ADMIN_ROLE: Role = ROLES[1];
export const SUPER_ADMIN_ROLE: Role = ROLES[3];
const ROLE_NOT_ALLOWED_CODE = ERROR_CODES[7];

export function hasCondoAdminRole(user: AuthUser | null | undefined): boolean {
  return Boolean(user?.roles.includes(CONDO_ADMIN_ROLE));
}

export function hasSuperAdminRole(user: AuthUser | null | undefined): boolean {
  return Boolean(user?.roles.includes(SUPER_ADMIN_ROLE));
}

export function hasAnyPortalRole(user: AuthUser | null | undefined): boolean {
  return hasCondoAdminRole(user) || hasSuperAdminRole(user);
}

export function getPrimaryRole(user: AuthUser | null | undefined): Role {
  if (hasCondoAdminRole(user)) {
    return CONDO_ADMIN_ROLE;
  }
  if (hasSuperAdminRole(user)) {
    return SUPER_ADMIN_ROLE;
  }
  return user?.roles[0] ?? CONDO_ADMIN_ROLE;
}

export function getDefaultHomeRoute(user: AuthUser | null | undefined): string {
  if (!user) {
    return '/login';
  }
  if (user.mustChangePassword) {
    return '/change-password';
  }
  if (hasCondoAdminRole(user)) {
    return '/dashboard';
  }
  if (hasSuperAdminRole(user)) {
    return '/super';
  }
  return '/login';
}

export function resolvePostLoginRoute(
  user: AuthUser | null | undefined,
  rememberedPath: string | null,
): string {
  const defaultRoute = getDefaultHomeRoute(user);
  if (!user || user.mustChangePassword) {
    return defaultRoute;
  }
  const safePath = normalizeRememberedPath(rememberedPath);
  if (safePath && hasCondoAdminRole(user)) {
    return safePath;
  }
  return defaultRoute;
}

function connectSocketIfActiveAdmin(user: AuthUser): void {
  if (!user.mustChangePassword && hasCondoAdminRole(user)) {
    const token = getAccessToken();
    if (token) {
      connectSessionSocket(token);
    }
  } else {
    disconnectSessionSocket();
  }
}

let restorePromise: Promise<AuthUser | null> | null = null;
let socketDisconnectHook: (() => void) | null = null;

export function registerSocketDisconnectHook(hook: (() => void) | null): void {
  socketDisconnectHook = hook;
}

export async function loginWithPassword(phoneNumber: string, password: string): Promise<AuthUser> {
  const loginRes = await apiClient.post('/auth/login', { phoneNumber, password });
  const parsedLogin: LoginResponse = validateBoundary(
    'POST /auth/login',
    LoginResponseSchema,
    loginRes.data,
  );
  setTokens(parsedLogin.accessToken, parsedLogin.refreshToken);

  const meRes = await apiClient.get('/auth/me');
  const meUser = validateBoundary('GET /auth/me', AuthUserSchema, meRes.data);
  if (!hasAnyPortalRole(meUser)) {
    clearLocalAuthSession();
    throw new ApiError(ROLE_NOT_ALLOWED_CODE, 403);
  }
  const resolvedUser: AuthUser = {
    ...meUser,
    mustChangePassword: parsedLogin.mustChangePassword || meUser.mustChangePassword,
  };
  connectSocketIfActiveAdmin(resolvedUser);
  return resolvedUser;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const res = await apiClient.get('/auth/me');
  return validateBoundary('GET /auth/me', AuthUserSchema, res.data);
}

/**
 * Module-level single-flight session restore. Safe under React StrictMode double-mount:
 * concurrent or repeated mount calls share the exact same in-flight promise so
 * POST /auth/refresh is never sent more than once for a given refresh token.
 */
export function restoreSessionSingleFlight(): Promise<AuthUser | null> {
  if (restorePromise) {
    return restorePromise;
  }

  const refreshToken = getRefreshToken();
  const accessToken = getAccessToken();
  if (!refreshToken && !accessToken) {
    return Promise.resolve(null);
  }

  restorePromise = (async () => {
    try {
      if (!getAccessToken() && getRefreshToken()) {
        await refreshSessionSingleFlight();
      }
      const restored = await fetchCurrentUser();
      if (!hasAnyPortalRole(restored)) {
        clearTokens();
        clearRememberedDestination();
        disconnectSessionSocket();
        return null;
      }
      connectSocketIfActiveAdmin(restored);
      return restored;
    } catch {
      clearTokens();
      clearRememberedDestination();
      disconnectSessionSocket();
      return null;
    } finally {
      restorePromise = null;
    }
  })();

  return restorePromise;
}

export async function changePasswordRequest(
  currentPassword: string,
  newPassword: string,
): Promise<AuthUser> {
  await apiClient.post('/auth/change-password', { currentPassword, newPassword });
  const updated = await fetchCurrentUser();
  connectSocketIfActiveAdmin(updated);
  return updated;
}

export async function logoutSession(): Promise<void> {
  const refreshToken = getRefreshToken();
  try {
    if (refreshToken) {
      await apiClient.post('/auth/logout', { refreshToken });
    }
  } finally {
    clearTokens();
    clearRememberedDestination();
    restorePromise = null;
    disconnectSessionSocket();
    socketDisconnectHook?.();
  }
}

export function clearLocalAuthSession(): void {
  clearTokens();
  restorePromise = null;
  disconnectSessionSocket();
  socketDisconnectHook?.();
}
