import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n';
import { registerAuthHandlers, type AuthUser } from '../../shared/api';
import {
  disconnectSessionSocket,
  reconnectSocketWithToken,
  registerSocketUnauthorizedHandler,
} from '../../shared/realtime';
import { useToast } from '../../shared/ui';
import {
  changePasswordRequest,
  clearLocalAuthSession,
  hasAnyPortalRole,
  hasCondoAdminRole,
  hasSuperAdminRole,
  loginWithPassword,
  logoutSession,
  resolvePostLoginRoute,
  restoreSessionSingleFlight,
} from './authService';
import { clearRememberedDestination, consumeRememberedDestination } from './rememberedDestination';
import { AuthContext, type AuthContextValue, type AuthStatus } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  const wasAuthenticatedRef = useRef(false);
  useEffect(() => {
    wasAuthenticatedRef.current = status === 'authenticated';
  }, [status]);

  const handleForcedLogout = useCallback(() => {
    const hadActiveSession = wasAuthenticatedRef.current;
    clearRememberedDestination();
    clearLocalAuthSession();
    queryClient.clear();
    setUser(null);
    setStatus('unauthenticated');
    if (hadActiveSession) {
      showToast(t('errors.UNAUTHORIZED'), 'error');
    }
    navigate('/login', { replace: true });
  }, [navigate, queryClient, showToast]);

  useEffect(() => {
    registerAuthHandlers({
      onLogout: handleForcedLogout,
      onTokensRefreshed: (newAccessToken) => {
        reconnectSocketWithToken(newAccessToken);
      },
      onPasswordChangeRequired: () => {
        disconnectSessionSocket();
        setUser((prev) => (prev ? { ...prev, mustChangePassword: true } : prev));
        navigate('/change-password', { replace: true });
      },
    });
    registerSocketUnauthorizedHandler(handleForcedLogout);

    return () => {
      registerAuthHandlers({});
      registerSocketUnauthorizedHandler(null);
    };
  }, [handleForcedLogout, navigate]);

  useEffect(() => {
    let active = true;

    restoreSessionSingleFlight()
      .then((restoredUser) => {
        if (!active) {
          return;
        }
        if (restoredUser && hasAnyPortalRole(restoredUser)) {
          setUser(restoredUser);
          setStatus('authenticated');
          return;
        }
        if (restoredUser) {
          clearRememberedDestination();
          clearLocalAuthSession();
        }
        setUser(null);
        setStatus('unauthenticated');
      })
      .catch(() => {
        if (!active) {
          return;
        }
        clearRememberedDestination();
        clearLocalAuthSession();
        setUser(null);
        setStatus('unauthenticated');
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (phoneNumber: string, password: string): Promise<AuthUser> => {
      queryClient.clear();
      const authenticatedUser = await loginWithPassword(phoneNumber, password);
      const remembered = consumeRememberedDestination();
      const target = resolvePostLoginRoute(authenticatedUser, remembered);
      setUser(authenticatedUser);
      setStatus('authenticated');
      navigate(target, { replace: true });
      return authenticatedUser;
    },
    [navigate, queryClient],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthUser> => {
      const updatedUser = await changePasswordRequest(currentPassword, newPassword);
      setUser(updatedUser);
      setStatus('authenticated');
      return updatedUser;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } catch {
      // Ignore network/server errors during sign-out; local session must still end cleanly.
    } finally {
      clearRememberedDestination();
      clearLocalAuthSession();
      queryClient.clear();
      setUser(null);
      setStatus('unauthenticated');
      showToast(t('header.signOutSuccess'), 'info');
      navigate('/login', { replace: true });
    }
  }, [navigate, queryClient, showToast]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isCondoAdmin: hasCondoAdminRole(user),
      isSuperAdmin: hasSuperAdminRole(user),
      login,
      logout,
      changePassword,
    }),
    [status, user, login, logout, changePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
