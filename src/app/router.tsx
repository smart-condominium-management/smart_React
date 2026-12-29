import { Box } from '@mui/material';
import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnnouncementsPage } from '../features/admin/announcements/AnnouncementsPage';
import { BlocksUnitsPage } from '../features/admin/blocks-units/BlocksUnitsPage';
import { CommunityPage } from '../features/admin/community/CommunityPage';
import { DashboardPage } from '../features/admin/dashboard/DashboardPage';
import { EqubPage } from '../features/admin/equb/EqubPage';
import { IddirPage } from '../features/admin/iddir/IddirPage';
import { MaintenancePage } from '../features/admin/maintenance/MaintenancePage';
import { NotificationsPage } from '../features/admin/notifications/NotificationsPage';
import { PaymentsPage } from '../features/admin/payments/PaymentsPage';
import { ResidentsPage } from '../features/admin/residents/ResidentsPage';
import { ChangePasswordPage } from '../features/auth/ChangePasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { getDefaultHomeRoute } from '../features/auth/authService';
import { setRememberedDestination } from '../features/auth/rememberedDestination';
import { useAuth } from '../features/auth/useAuth';
import { SuperPlaceholderPage } from '../features/super/SuperPlaceholderPage';
import { useLanguage } from '../i18n';
import { LoadingState } from '../shared/ui';
import { AdminLayout } from './AdminLayout';
import { NotFoundPage } from './NotFoundPage';

function FullScreenAuthLoader() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
      }}
    >
      <LoadingState />
    </Box>
  );
}

function RedirectToLogin() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setRememberedDestination(`${location.pathname}${location.search}${location.hash}`);
    navigate('/login', { replace: true });
  }, [location.hash, location.pathname, location.search, navigate]);

  return null;
}

function LoginRoute() {
  const { status, user } = useAuth();
  if (status === 'loading') {
    return <FullScreenAuthLoader />;
  }
  if (status === 'authenticated' && user) {
    return <Navigate to={getDefaultHomeRoute(user)} replace />;
  }
  return <LoginPage />;
}

function RequireAuth() {
  const { status } = useAuth();
  if (status === 'loading') {
    return <FullScreenAuthLoader />;
  }
  if (status === 'unauthenticated') {
    return <RedirectToLogin />;
  }
  return <Outlet />;
}

function RequirePasswordChanged() {
  const { user } = useAuth();
  if (user?.mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }
  return <Outlet />;
}

function RequireCondoAdmin() {
  const { isCondoAdmin, isSuperAdmin } = useAuth();
  if (!isCondoAdmin) {
    return <Navigate to={isSuperAdmin ? '/super' : '/login'} replace />;
  }
  return <Outlet />;
}

function RequireSuperAdmin() {
  const { isSuperAdmin, isCondoAdmin } = useAuth();
  if (!isSuperAdmin) {
    return <Navigate to={isCondoAdmin ? '/dashboard' : '/login'} replace />;
  }
  return <Outlet />;
}

export function AppRoutes() {
  // Subscribe to active language so route elements re-render cleanly when language changes.
  useLanguage();
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />

      <Route element={<RequireAuth />}>
        <Route path="/change-password" element={<ChangePasswordPage />} />

        <Route element={<RequirePasswordChanged />}>
          <Route element={<RequireSuperAdmin />}>
            <Route path="/super" element={<SuperPlaceholderPage />} />
          </Route>

          <Route element={<RequireCondoAdmin />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route element={<AdminLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/residents" element={<ResidentsPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/equb" element={<EqubPage />} />
              <Route path="/iddir" element={<IddirPage />} />
              <Route path="/announcements" element={<AnnouncementsPage />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/blocks-units" element={<BlocksUnitsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
