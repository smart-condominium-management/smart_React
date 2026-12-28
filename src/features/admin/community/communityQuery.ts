import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLanguage } from '../../../i18n';
import {
  apiClient,
  CreatePromotionResponseSchema,
  LostFoundItemSchema,
  queryKeys,
  RoomListingItemSchema,
  unwrapList,
  validateBoundary,
  type CreatePromotionResponse,
  type LostFoundItem,
  type RoomListingItem,
  type UnwrappedList,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import type {
  Language,
  LostFoundStatus,
  PromotionCategory,
  RoomListingStatus,
  RoomModel,
} from '../../../shared/enums';

export const COMMUNITY_POLL_INTERVAL_MS = 60_000;

interface TrilingualRecord {
  originalLang: Language;
  titleAm?: string | null;
  titleOm?: string | null;
  titleEn?: string | null;
  descriptionAm?: string | null;
  descriptionOm?: string | null;
  descriptionEn?: string | null;
}

export function resolveTrilingualField(
  item: TrilingualRecord,
  kind: 'title' | 'description',
  preferredLanguage: Language = getLanguage(),
): string | null {
  const slots: Record<Language, string | null | undefined> =
    kind === 'title'
      ? { EN: item.titleEn, AM: item.titleAm, OM: item.titleOm }
      : { EN: item.descriptionEn, AM: item.descriptionAm, OM: item.descriptionOm };

  const candidates = [
    slots[preferredLanguage],
    slots[item.originalLang],
    slots.AM,
    slots.OM,
    slots.EN,
  ];

  for (const value of candidates) {
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

export async function fetchRoomsList(): Promise<UnwrappedList<RoomListingItem>> {
  const response = await apiClient.get('/rooms');
  return unwrapList(response.data, RoomListingItemSchema, 'GET /rooms');
}

export function useRoomsQuery() {
  return useQuery({
    queryKey: [...queryKeys.rooms, 'list'] as const,
    queryFn: fetchRoomsList,
    enabled: isCapabilityEnabled('roomsList'),
    refetchOnWindowFocus: true,
    refetchInterval: COMMUNITY_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export interface CreateRoomInput {
  model: RoomModel;
  price: string;
  originalLang: Language;
  title: string;
  description?: string;
  blockName?: string;
  floorNo?: number;
  contactPhone: string;
}

export function useCreateRoomMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateRoomInput): Promise<RoomListingItem> => {
      const response = await apiClient.post('/rooms', input);
      return validateBoundary('POST /rooms', RoomListingItemSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.rooms }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface UpdateRoomStatusVariables {
  roomId: string;
  status: RoomListingStatus;
}

export function useUpdateRoomStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ roomId, status }: UpdateRoomStatusVariables): Promise<RoomListingItem> => {
      const response = await apiClient.patch(`/rooms/${roomId}`, { status });
      return validateBoundary('PATCH /rooms/:id', RoomListingItemSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.rooms }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export async function fetchLostFoundList(): Promise<UnwrappedList<LostFoundItem>> {
  const response = await apiClient.get('/lost-found');
  return unwrapList(response.data, LostFoundItemSchema, 'GET /lost-found');
}

export function useLostFoundQuery() {
  return useQuery({
    queryKey: [...queryKeys.lostFound, 'list'] as const,
    queryFn: fetchLostFoundList,
    enabled: isCapabilityEnabled('lostFoundList'),
    refetchOnWindowFocus: true,
    refetchInterval: COMMUNITY_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export interface UpdateLostFoundStatusVariables {
  itemId: string;
  status: LostFoundStatus;
}

export function useUpdateLostFoundStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemId,
      status,
    }: UpdateLostFoundStatusVariables): Promise<LostFoundItem> => {
      const response = await apiClient.patch(`/lost-found/${itemId}`, { status });
      return validateBoundary('PATCH /lost-found/:id', LostFoundItemSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.lostFound }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface SubmitOfferInput {
  businessName: string;
  contactPhone: string;
  category: PromotionCategory;
  originalLang: Language;
  title: string;
  description: string;
  price: string;
  expiresAt: string;
}

export function useSubmitOfferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SubmitOfferInput): Promise<CreatePromotionResponse> => {
      // Never send condoId from client; CreatePromotionBodySchema defaults scope to PLATFORM.
      const response = await apiClient.post('/admin/promotions', input);
      return validateBoundary(
        'POST /admin/promotions',
        CreatePromotionResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}
