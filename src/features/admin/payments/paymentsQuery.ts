import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AdminPaymentItemSchema,
  AdminResidentItemSchema,
  apiClient,
  ApprovePaymentResponseSchema,
  CashPaymentResponseSchema,
  queryKeys,
  RejectPaymentResponseSchema,
  unwrapList,
  validateBoundary,
  type AdminPaymentItem,
  type AdminResidentItem,
  type ApprovePaymentResponse,
  type CashPaymentResponse,
  type RejectPaymentResponse,
  type UnwrappedList,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import {
  PAYMENT_STATUSES,
  ROLES,
  USER_STATUSES,
  type PaymentStatus,
  type Role,
  type UserStatus,
} from '../../../shared/enums';

export const PAYMENTS_PAGE_LIMIT = 20;
export const PAYMENTS_POLL_INTERVAL_MS = 60_000;

export const PENDING_PAYMENT_STATUS: PaymentStatus = PAYMENT_STATUSES[0];
export const APPROVED_PAYMENT_STATUS: PaymentStatus = PAYMENT_STATUSES[1];
export const REJECTED_PAYMENT_STATUS: PaymentStatus = PAYMENT_STATUSES[2];

const ACTIVE_RESIDENT_STATUS: UserStatus = USER_STATUSES[1];
const RESIDENT_ROLE: Role = ROLES[0];

export async function fetchPaymentsList(
  status: PaymentStatus,
  page: number,
  limit = PAYMENTS_PAGE_LIMIT,
): Promise<UnwrappedList<AdminPaymentItem>> {
  const response = await apiClient.get('/admin/payments', {
    params: { status, page, limit },
  });
  return unwrapList(response.data, AdminPaymentItemSchema, 'GET /admin/payments');
}

export function usePaymentsQuery(status: PaymentStatus, page: number) {
  return useQuery({
    queryKey: [...queryKeys.payments, status, page, PAYMENTS_PAGE_LIMIT] as const,
    queryFn: () => fetchPaymentsList(status, page, PAYMENTS_PAGE_LIMIT),
    enabled: isCapabilityEnabled('paymentsList'),
    refetchOnWindowFocus: true,
    refetchInterval: PAYMENTS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function usePendingPaymentsTabCount() {
  return useQuery({
    queryKey: [...queryKeys.payments, 'pending-count'] as const,
    queryFn: () => fetchPaymentsList(PENDING_PAYMENT_STATUS, 1, 1),
    enabled: isCapabilityEnabled('paymentsList'),
    refetchOnWindowFocus: true,
    refetchInterval: PAYMENTS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    select: (result) => result.meta?.total,
  });
}

export function useActiveResidentsForCashQuery(enabled: boolean) {
  return useQuery({
    queryKey: [...queryKeys.residents, 'active-for-cash'] as const,
    queryFn: async (): Promise<AdminResidentItem[]> => {
      const response = await apiClient.get('/admin/residents', {
        params: { status: ACTIVE_RESIDENT_STATUS, page: 1, limit: 100 },
      });
      const { items } = unwrapList(response.data, AdminResidentItemSchema, 'GET /admin/residents');
      return items.filter(
        (item) => item.status === ACTIVE_RESIDENT_STATUS && item.roles.includes(RESIDENT_ROLE),
      );
    },
    enabled: enabled && isCapabilityEnabled('paymentsCash'),
  });
}

export function useApprovePaymentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (paymentId: string): Promise<ApprovePaymentResponse> => {
      const response = await apiClient.post(`/admin/payments/${paymentId}/approve`);
      return validateBoundary(
        'POST /admin/payments/:id/approve',
        ApprovePaymentResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.payments }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface RejectPaymentVariables {
  paymentId: string;
  reason: string;
}

export function useRejectPaymentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      paymentId,
      reason,
    }: RejectPaymentVariables): Promise<RejectPaymentResponse> => {
      const response = await apiClient.post(`/admin/payments/${paymentId}/reject`, { reason });
      return validateBoundary(
        'POST /admin/payments/:id/reject',
        RejectPaymentResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.payments }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface CashPaymentVariables {
  userId: string;
  amount: string;
}

export function useCashPaymentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, amount }: CashPaymentVariables): Promise<CashPaymentResponse> => {
      const response = await apiClient.post('/admin/payments/cash', { userId, amount });
      return validateBoundary(
        'POST /admin/payments/cash',
        CashPaymentResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.payments }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}
