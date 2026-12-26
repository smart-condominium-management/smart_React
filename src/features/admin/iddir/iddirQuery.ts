import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AdminIddirItemSchema,
  apiClient,
  ApproveIddirMemberResponseSchema,
  CreateIddirResponseSchema,
  GenerateDuesResponseSchema,
  IddirClaimItemSchema,
  IddirJoinRequestItemSchema,
  queryKeys,
  unwrapList,
  validateBoundary,
  type AdminIddirItem,
  type AdminResidentItem,
  type ApproveIddirMemberResponse,
  type CreateIddirResponse,
  type GenerateDuesResponse,
  type IddirClaimItem,
  type IddirJoinRequestItem,
  type UnwrappedList,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { ROLES, type Role } from '../../../shared/enums';
import { ACTIVE_STATUS, fetchResidentsList } from '../residents/residentsQuery';

export const IDDIR_POLL_INTERVAL_MS = 60_000;
export const IDDIR_SUBLIST_PAGE_LIMIT = 20;

const RESIDENT_ROLE: Role = ROLES[0];

export type IddirClaimsTab = 'SUBMITTED' | 'PAID';

export async function fetchIddirsList(): Promise<UnwrappedList<AdminIddirItem>> {
  const response = await apiClient.get('/admin/iddirs');
  return unwrapList(response.data, AdminIddirItemSchema, 'GET /admin/iddirs');
}

export function useIddirsQuery() {
  return useQuery({
    queryKey: [...queryKeys.iddir, 'list'] as const,
    queryFn: fetchIddirsList,
    enabled: isCapabilityEnabled('iddirsList'),
    refetchOnWindowFocus: true,
    refetchInterval: IDDIR_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export async function fetchIddirJoinRequests(
  iddirId: string,
  page: number,
  limit = IDDIR_SUBLIST_PAGE_LIMIT,
): Promise<UnwrappedList<IddirJoinRequestItem>> {
  const response = await apiClient.get(`/admin/iddirs/${iddirId}/join-requests`, {
    params: { page, limit },
  });
  return unwrapList(
    response.data,
    IddirJoinRequestItemSchema,
    'GET /admin/iddirs/:id/join-requests',
  );
}

export function useIddirJoinRequestsQuery(iddirId: string | null, page: number) {
  return useQuery({
    queryKey: [
      ...queryKeys.iddir,
      'join-requests',
      iddirId,
      page,
      IDDIR_SUBLIST_PAGE_LIMIT,
    ] as const,
    queryFn: () => fetchIddirJoinRequests(iddirId as string, page, IDDIR_SUBLIST_PAGE_LIMIT),
    enabled: Boolean(iddirId) && isCapabilityEnabled('iddirPendingJoinList'),
    refetchOnWindowFocus: true,
    refetchInterval: IDDIR_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export async function fetchIddirClaims(
  iddirId: string,
  page: number,
  limit = IDDIR_SUBLIST_PAGE_LIMIT,
): Promise<UnwrappedList<IddirClaimItem>> {
  const response = await apiClient.get(`/admin/iddirs/${iddirId}/claims`, {
    params: { page, limit },
  });
  return unwrapList(response.data, IddirClaimItemSchema, 'GET /admin/iddirs/:id/claims');
}

export function useIddirClaimsQuery(iddirId: string | null, page: number) {
  return useQuery({
    queryKey: [...queryKeys.iddir, 'claims', iddirId, page, IDDIR_SUBLIST_PAGE_LIMIT] as const,
    queryFn: () => fetchIddirClaims(iddirId as string, page, IDDIR_SUBLIST_PAGE_LIMIT),
    enabled: Boolean(iddirId) && isCapabilityEnabled('iddirClaimsList'),
    refetchOnWindowFocus: true,
    refetchInterval: IDDIR_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useActiveResidentsForLeaderQuery(enabled: boolean) {
  return useQuery({
    queryKey: [...queryKeys.residents, 'active-for-iddir-leader'] as const,
    queryFn: async (): Promise<AdminResidentItem[]> => {
      const result = await fetchResidentsList(ACTIVE_STATUS, 1, 100);
      return result.items.filter((item) => item.roles.includes(RESIDENT_ROLE));
    },
    enabled: enabled && isCapabilityEnabled('residentsList'),
  });
}

export interface CreateIddirInput {
  name: string;
  description?: string;
  monthlyContribution: string;
  leaderId?: string;
}

export function useCreateIddirMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateIddirInput): Promise<CreateIddirResponse> => {
      const response = await apiClient.post('/admin/iddirs', input);
      return validateBoundary('POST /admin/iddirs', CreateIddirResponseSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.iddir }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface ApproveIddirMemberVariables {
  iddirId: string;
  memberId: string;
}

export function useApproveIddirMemberMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      iddirId,
      memberId,
    }: ApproveIddirMemberVariables): Promise<ApproveIddirMemberResponse> => {
      const response = await apiClient.post(`/admin/iddirs/${iddirId}/members/${memberId}/approve`);
      return validateBoundary(
        'POST /admin/iddirs/:id/members/:memberId/approve',
        ApproveIddirMemberResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.iddir }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface GenerateDuesVariables {
  iddirId: string;
  period: string;
}

export function useGenerateDuesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      iddirId,
      period,
    }: GenerateDuesVariables): Promise<GenerateDuesResponse> => {
      const response = await apiClient.post(`/admin/iddirs/${iddirId}/generate-dues`, { period });
      return validateBoundary(
        'POST /admin/iddirs/:id/generate-dues',
        GenerateDuesResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.iddir }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface ApproveIddirClaimVariables {
  iddirId: string;
  claimId: string;
  amountApproved: string;
  adminNote?: string;
}

export function useApproveIddirClaimMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      iddirId,
      claimId,
      amountApproved,
      adminNote,
    }: ApproveIddirClaimVariables): Promise<IddirClaimItem> => {
      const payload: { amountApproved: string; adminNote?: string } = { amountApproved };
      if (adminNote !== undefined) {
        payload.adminNote = adminNote;
      }
      const response = await apiClient.post(
        `/admin/iddirs/${iddirId}/claims/${claimId}/approve`,
        payload,
      );
      return validateBoundary(
        'POST /admin/iddirs/:id/claims/:claimId/approve',
        IddirClaimItemSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.iddir }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}
