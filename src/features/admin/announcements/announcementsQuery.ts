import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AnnouncementItemSchema,
  AnnouncementPreviewSchema,
  AnnouncementReadStatsSchema,
  apiClient,
  queryKeys,
  unwrapList,
  validateBoundary,
  type AnnouncementItem,
  type AnnouncementPreview,
  type AnnouncementReadStats,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import type { AnnouncementType, Language } from '../../../shared/enums';

export const ANNOUNCEMENT_TITLE_MIN = 2;
export const ANNOUNCEMENT_TITLE_MAX = 120;
export const ANNOUNCEMENT_BODY_MIN = 5;
export const ANNOUNCEMENT_BODY_MAX = 5000;

export interface CreateAnnouncementPayload {
  type: AnnouncementType;
  originalLang: Language;
  title: string;
  body: string;
  isPinned?: boolean;
  expiresAt?: string | null;
}

export function containsMockAiMarker(...values: Array<string | null | undefined>): boolean {
  return values.some((value) => typeof value === 'string' && value.includes('[MOCK'));
}

export async function fetchAnnouncements(): Promise<AnnouncementItem[]> {
  const response = await apiClient.get('/announcements');
  const { items } = unwrapList(response.data, AnnouncementItemSchema, 'GET /announcements');
  return items;
}

export function useAnnouncementsQuery() {
  return useQuery({
    queryKey: queryKeys.announcements,
    queryFn: fetchAnnouncements,
  });
}

export async function fetchAnnouncementReadStats(
  announcementId: string,
): Promise<AnnouncementReadStats> {
  const response = await apiClient.get(`/announcements/${announcementId}/read-stats`);
  return validateBoundary(
    'GET /announcements/:id/read-stats',
    AnnouncementReadStatsSchema,
    response.data,
  );
}

export function useAnnouncementReadStatsQuery(announcementId: string | null) {
  return useQuery({
    queryKey: [...queryKeys.announcements, 'read-stats', announcementId] as const,
    queryFn: () => fetchAnnouncementReadStats(announcementId!),
    enabled: Boolean(announcementId) && isCapabilityEnabled('announcementsReadStats'),
  });
}

export function usePreviewAnnouncementMutation() {
  return useMutation({
    mutationFn: async (payload: CreateAnnouncementPayload): Promise<AnnouncementPreview> => {
      const response = await apiClient.post('/announcements/preview', payload);
      return validateBoundary(
        'POST /announcements/preview',
        AnnouncementPreviewSchema,
        response.data,
      );
    },
  });
}

export function usePublishAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateAnnouncementPayload): Promise<AnnouncementItem> => {
      const response = await apiClient.post('/announcements', payload);
      return validateBoundary('POST /announcements', AnnouncementItemSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.announcements }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}
