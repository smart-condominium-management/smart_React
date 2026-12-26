import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AdminEqubItemSchema,
  apiClient,
  ApproveEqubMemberResponseSchema,
  CloseEqubResponseSchema,
  CreateEqubResponseSchema,
  DrawEqubWinnerResponseSchema,
  EqubJoinRequestItemSchema,
  queryKeys,
  unwrapList,
  validateBoundary,
  type AdminEqubItem,
  type ApproveEqubMemberResponse,
  type CloseEqubResponse,
  type CreateEqubResponse,
  type DrawEqubWinnerResponse,
  type EqubJoinRequestItem,
  type UnwrappedList,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import type { Language } from '../../../shared/enums';

export const EQUBS_POLL_INTERVAL_MS = 60_000;
export const EQUB_JOIN_REQUESTS_PAGE_LIMIT = 20;

export function computeEqubProgress(
  equb: Pick<AdminEqubItem, 'status' | 'currentRound' | 'maxMembers'>,
): {
  drawnRounds: number;
  totalRounds: number;
  percent: number;
} {
  const totalRounds = Math.max(0, equb.maxMembers);
  if (totalRounds === 0) {
    return { drawnRounds: 0, totalRounds: 0, percent: 0 };
  }
  const drawnRounds =
    equb.status === 'COMPLETED'
      ? totalRounds
      : equb.status === 'OPEN' || equb.currentRound <= 1
        ? 0
        : Math.min(equb.currentRound - 1, totalRounds);
  const percent = Math.round((drawnRounds / totalRounds) * 100);
  return { drawnRounds, totalRounds, percent };
}

export async function fetchEqubsList(): Promise<UnwrappedList<AdminEqubItem>> {
  const response = await apiClient.get('/admin/equbs');
  return unwrapList(response.data, AdminEqubItemSchema, 'GET /admin/equbs');
}

export function useEqubsQuery() {
  return useQuery({
    queryKey: [...queryKeys.equbs, 'list'] as const,
    queryFn: fetchEqubsList,
    enabled: isCapabilityEnabled('equbsList'),
    refetchOnWindowFocus: true,
    refetchInterval: EQUBS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export async function fetchEqubJoinRequests(
  equbId: string,
  page: number,
  limit = EQUB_JOIN_REQUESTS_PAGE_LIMIT,
): Promise<UnwrappedList<EqubJoinRequestItem>> {
  const response = await apiClient.get(`/admin/equbs/${equbId}/join-requests`, {
    params: { page, limit },
  });
  return unwrapList(response.data, EqubJoinRequestItemSchema, 'GET /admin/equbs/:id/join-requests');
}

export function useEqubJoinRequestsQuery(equbId: string | null, page: number) {
  return useQuery({
    queryKey: [
      ...queryKeys.equbs,
      'join-requests',
      equbId,
      page,
      EQUB_JOIN_REQUESTS_PAGE_LIMIT,
    ] as const,
    queryFn: () => fetchEqubJoinRequests(equbId as string, page, EQUB_JOIN_REQUESTS_PAGE_LIMIT),
    enabled: Boolean(equbId) && isCapabilityEnabled('equbJoinRequestList'),
    refetchOnWindowFocus: true,
  });
}

export interface CreateEqubInput {
  name: string;
  description?: string;
  originalLang: Language;
  contributionAmount: string;
  cycleDays: number;
  maxMembers: number;
}

export function useCreateEqubMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateEqubInput): Promise<CreateEqubResponse> => {
      const response = await apiClient.post('/admin/equbs', input);
      return validateBoundary('POST /admin/equbs', CreateEqubResponseSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.equbs }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface ApproveEqubMemberVariables {
  equbId: string;
  memberId: string;
}

export function useApproveEqubMemberMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      equbId,
      memberId,
    }: ApproveEqubMemberVariables): Promise<ApproveEqubMemberResponse> => {
      const response = await apiClient.post(`/admin/equbs/${equbId}/members/${memberId}/approve`);
      return validateBoundary(
        'POST /admin/equbs/:id/members/:memberId/approve',
        ApproveEqubMemberResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.equbs }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export function useDrawEqubWinnerMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (equbId: string): Promise<DrawEqubWinnerResponse> => {
      const response = await apiClient.post(`/admin/equbs/${equbId}/draw`);
      return validateBoundary(
        'POST /admin/equbs/:id/draw',
        DrawEqubWinnerResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.equbs }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export function useCloseEqubMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (equbId: string): Promise<CloseEqubResponse> => {
      const response = await apiClient.post(`/admin/equbs/${equbId}/close`);
      return validateBoundary(
        'POST /admin/equbs/:id/close',
        CloseEqubResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.equbs }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}
