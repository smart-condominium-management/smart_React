import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { t } from '../../../i18n';
import {
  AdminResidentItemSchema,
  apiClient,
  AuthUserSchema,
  queryKeys,
  ResetResidentPasswordResponseSchema,
  unwrapList,
  validateBoundary,
  type AdminResidentItem,
  type AuthUser,
  type ResetResidentPasswordResponse,
  type UnwrappedList,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { USER_STATUSES, type UserStatus } from '../../../shared/enums';

export const RESIDENTS_PAGE_LIMIT = 20;
export const RESIDENTS_POLL_INTERVAL_MS = 60_000;

export const PENDING_ACTIVATION_STATUS: UserStatus = USER_STATUSES[0];
export const ACTIVE_STATUS: UserStatus = USER_STATUSES[1];
export const SUSPENDED_STATUS: UserStatus = USER_STATUSES[2];

export type VerifyDecision = 'VERIFY' | 'REJECT';

export function formatResidentUnit(unit: AdminResidentItem['unit']): string {
  if (!unit) {
    return t('common.notAssigned');
  }
  return t('pages.residents.unitLabel', {
    block: unit.block.name,
    floor: unit.floorNo,
    unit: unit.unitNo,
  });
}

export interface VerifyResidentVariables {
  residentId: string;
  decision: VerifyDecision;
  reason?: string;
}

export async function fetchResidentsList(
  status: UserStatus,
  page: number,
  limit = RESIDENTS_PAGE_LIMIT,
): Promise<UnwrappedList<AdminResidentItem>> {
  const response = await apiClient.get('/admin/residents', {
    params: { status, page, limit },
  });
  return unwrapList(response.data, AdminResidentItemSchema, 'GET /admin/residents');
}

export function useResidentsQuery(status: UserStatus, page: number) {
  return useQuery({
    queryKey: [...queryKeys.residents, status, page, RESIDENTS_PAGE_LIMIT] as const,
    queryFn: () => fetchResidentsList(status, page, RESIDENTS_PAGE_LIMIT),
    enabled: isCapabilityEnabled('residentsList'),
    refetchOnWindowFocus: true,
    refetchInterval: RESIDENTS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function usePendingResidentsTabCount() {
  return useQuery({
    queryKey: [...queryKeys.residents, 'pending-count'] as const,
    queryFn: () => fetchResidentsList(PENDING_ACTIVATION_STATUS, 1, 1),
    enabled: isCapabilityEnabled('residentsList'),
    refetchOnWindowFocus: true,
    refetchInterval: RESIDENTS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    select: (result) => result.meta?.total,
  });
}

export function useVerifyResidentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      residentId,
      decision,
      reason,
    }: VerifyResidentVariables): Promise<AuthUser> => {
      const body = decision === 'VERIFY' ? { decision: 'VERIFY' } : { decision: 'REJECT', reason };
      const response = await apiClient.post(`/admin/residents/${residentId}/verify`, body);
      return validateBoundary('POST /admin/residents/:id/verify', AuthUserSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.residents }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export function useResetResidentPasswordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    // Returns one-time tempPassword directly to caller; never stored in query cache.
    mutationFn: async (residentId: string): Promise<ResetResidentPasswordResponse> => {
      const response = await apiClient.post(`/admin/residents/${residentId}/reset-password`);
      return validateBoundary(
        'POST /admin/residents/:id/reset-password',
        ResetResidentPasswordResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.residents });
    },
  });
}

export function useSuspendResidentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (residentId: string): Promise<AuthUser> => {
      const response = await apiClient.post(`/admin/residents/${residentId}/suspend`);
      return validateBoundary('POST /admin/residents/:id/suspend', AuthUserSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.residents }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}
