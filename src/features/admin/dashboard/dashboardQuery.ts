import { useQuery } from '@tanstack/react-query';
import {
  AdminDashboardSchema,
  apiClient,
  queryKeys,
  validateBoundary,
  type AdminDashboard,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';

export const DASHBOARD_POLL_INTERVAL_MS = 60_000;

export function resolveActivityRoute(entityType: string, action: string): string {
  switch (entityType) {
    case 'Payment':
      return '/payments';
    case 'User':
    case 'Resident':
      return '/residents';
    case 'Announcement':
      return '/announcements';
    case 'Report':
      return '/maintenance';
    case 'Equb':
      return '/equb';
    case 'IddirClaim':
    case 'Iddir':
      return '/iddir';
    default: {
      if (action.startsWith('PAYMENT_')) {
        return '/payments';
      }
      if (action.startsWith('RESIDENT_')) {
        return '/residents';
      }
      if (action.startsWith('ANNOUNCEMENT_')) {
        return '/announcements';
      }
      if (action.startsWith('REPORT_')) {
        return '/maintenance';
      }
      if (action.startsWith('EQUB_')) {
        return '/equb';
      }
      if (action.startsWith('IDDIR_')) {
        return '/iddir';
      }
      return '/dashboard';
    }
  }
}

export async function fetchAdminDashboard(): Promise<AdminDashboard> {
  const response = await apiClient.get('/admin/dashboard');
  return validateBoundary('GET /admin/dashboard', AdminDashboardSchema, response.data);
}

export function useAdminDashboardQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: fetchAdminDashboard,
    enabled: isCapabilityEnabled('dashboard'),
    refetchOnWindowFocus: true,
    refetchInterval: DASHBOARD_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}
