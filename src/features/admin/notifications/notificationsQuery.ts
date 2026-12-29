import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LanguageContextValue } from '../../../i18n';
import {
  apiClient,
  MarkAllNotificationsReadResponseSchema,
  NotificationItemSchema,
  NotificationUnreadCountSchema,
  queryKeys,
  unwrapList,
  validateBoundary,
  type MarkAllNotificationsReadResponse,
  type NotificationItem,
  type UnwrappedList,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';

export const NOTIFICATIONS_DROPDOWN_LIMIT = 10;
export const NOTIFICATIONS_PAGE_LIMIT = 20;
export const NOTIFICATIONS_POLL_INTERVAL_MS = 60_000;

const NOTIFICATION_ROUTE_MAP: Readonly<Record<string, string>> = {
  PAYMENT_CREATED: '/payments',
  PAYMENT_APPROVED: '/payments',
  PAYMENT_REJECTED: '/payments',
  ANNOUNCEMENT_PUBLISHED: '/announcements',
  PROBLEM_CREATED: '/maintenance',
  PROBLEM_UPDATED: '/maintenance',
  EQUB_JOIN_REQUESTED: '/equb',
  EQUB_JOIN_DECIDED: '/equb',
  EQUB_ROUND_DRAWN: '/equb',
  IDDIR_JOIN_REQUESTED: '/iddir',
  IDDIR_CLAIM_UPDATED: '/iddir',
  LOST_FOUND_CREATED: '/community',
  ROOM_LISTING_CREATED: '/community',
  PROMOTION_PUBLISHED: '/community',
};

const MAPPED_SIMPLE_NOTIFICATION_KEYS: Readonly<
  Record<string, { baseKey: string; messageKey?: string }>
> = {
  PAYMENT_CREATED: {
    baseKey: 'notificationTypes.PAYMENT_CREATED',
    messageKey: 'notificationTypes.PAYMENT_CREATED_MESSAGE',
  },
  PAYMENT_APPROVED: {
    baseKey: 'notificationTypes.PAYMENT_APPROVED',
    messageKey: 'notificationTypes.PAYMENT_APPROVED_MESSAGE',
  },
  PAYMENT_REJECTED: {
    baseKey: 'notificationTypes.PAYMENT_REJECTED',
    messageKey: 'notificationTypes.PAYMENT_REJECTED_MESSAGE',
  },
  ANNOUNCEMENT_PUBLISHED: {
    baseKey: 'notificationTypes.ANNOUNCEMENT_PUBLISHED',
    messageKey: 'notificationTypes.ANNOUNCEMENT_PUBLISHED_MESSAGE',
  },
  PROBLEM_CREATED: {
    baseKey: 'notificationTypes.PROBLEM_CREATED',
    messageKey: 'notificationTypes.PROBLEM_CREATED_MESSAGE',
  },
  PROBLEM_UPDATED: {
    baseKey: 'notificationTypes.PROBLEM_UPDATED',
    messageKey: 'notificationTypes.PROBLEM_UPDATED_MESSAGE',
  },
  EQUB_JOIN_REQUESTED: { baseKey: 'notificationTypes.EQUB_JOIN_REQUESTED' },
  EQUB_JOIN_DECIDED: { baseKey: 'notificationTypes.EQUB_JOIN_DECIDED' },
  EQUB_ROUND_DRAWN: { baseKey: 'notificationTypes.EQUB_ROUND_DRAWN' },
  IDDIR_JOIN_REQUESTED: { baseKey: 'notificationTypes.IDDIR_JOIN_REQUESTED' },
  IDDIR_CLAIM_UPDATED: { baseKey: 'notificationTypes.IDDIR_CLAIM_UPDATED' },
  ROOM_LISTING_CREATED: { baseKey: 'notificationTypes.ROOM_LISTING_CREATED' },
  PROMOTION_PUBLISHED: { baseKey: 'notificationTypes.PROMOTION_PUBLISHED' },
};

function readPayloadRecord(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }
  return payload as Record<string, unknown>;
}

function readNonEmptyString(record: Record<string, unknown> | null, field: string): string | null {
  if (!record) {
    return null;
  }
  const value = record[field];
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function resolveNotificationRoute(type: string): string | null {
  return NOTIFICATION_ROUTE_MAP[type] ?? null;
}

export function formatNotificationText(
  item: NotificationItem,
  t: LanguageContextValue['t'],
): string {
  const payload = readPayloadRecord(item.payload);

  if (item.type === 'CHAT_REPLY') {
    const fromName = readNonEmptyString(payload, 'fromName');
    const preview = readNonEmptyString(payload, 'preview');
    if (fromName && preview) {
      return t('notificationTypes.CHAT_REPLY_WITH_PREVIEW', { fromName, preview });
    }
    return t('notificationTypes.CHAT_REPLY');
  }

  if (item.type === 'LOST_FOUND_CREATED') {
    const message = readNonEmptyString(payload, 'message');
    const proofNote = readNonEmptyString(payload, 'proofNote');
    if (message && proofNote) {
      return t('notificationTypes.LOST_FOUND_CREATED_PROOF', { message, proofNote });
    }
    if (message) {
      return t('notificationTypes.LOST_FOUND_CREATED_MESSAGE', { message });
    }
    return t('notificationTypes.LOST_FOUND_CREATED');
  }

  const mapped = MAPPED_SIMPLE_NOTIFICATION_KEYS[item.type];
  if (!mapped) {
    return item.type;
  }

  const message = readNonEmptyString(payload, 'message');
  if (message && mapped.messageKey) {
    return t(mapped.messageKey, { message });
  }
  return t(mapped.baseKey);
}

export async function fetchNotificationsList(
  page: number,
  limit = NOTIFICATIONS_PAGE_LIMIT,
): Promise<UnwrappedList<NotificationItem>> {
  const response = await apiClient.get('/notifications', {
    params: { page, limit },
  });
  return unwrapList(response.data, NotificationItemSchema, 'GET /notifications');
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const response = await apiClient.get('/notifications/unread-count');
  const validated = validateBoundary(
    'GET /notifications/unread-count',
    NotificationUnreadCountSchema,
    response.data,
  );
  return validated.unread;
}

export function useNotificationsListQuery(
  page: number,
  limit = NOTIFICATIONS_PAGE_LIMIT,
  enabled = true,
) {
  return useQuery({
    queryKey: [...queryKeys.notifications, 'list', page, limit] as const,
    queryFn: () => fetchNotificationsList(page, limit),
    enabled: enabled && isCapabilityEnabled('notifications'),
    refetchOnWindowFocus: true,
    refetchInterval: NOTIFICATIONS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useNotificationsUnreadCountQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notificationsUnread,
    queryFn: fetchUnreadNotificationCount,
    enabled: enabled && isCapabilityEnabled('notifications'),
    refetchOnWindowFocus: true,
    refetchInterval: NOTIFICATIONS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await apiClient.post(`/notifications/${notificationId}/read`);
      return validateBoundary(
        `POST /notifications/${notificationId}/read`,
        NotificationItemSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<MarkAllNotificationsReadResponse> => {
      const response = await apiClient.post('/notifications/mark-all-read');
      return validateBoundary(
        'POST /notifications/mark-all-read',
        MarkAllNotificationsReadResponseSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}
