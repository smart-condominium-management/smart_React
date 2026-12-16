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
