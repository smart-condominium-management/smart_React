import { io, type Socket } from 'socket.io-client';
import { appQueryClient, getAccessToken, queryKeys, refreshSessionSingleFlight } from '../api';
import { isCapabilityEnabled } from '../capabilities';

export type RealtimeConnectionState = 'connected' | 'reconnecting' | 'offline';

const MAX_HANDLED_EVENT_IDS = 500;

const EVENT_QUERY_INVALIDATIONS: ReadonlyArray<{
  event: string;
  targets: ReadonlyArray<readonly string[]>;
}> = [
  { event: 'payment:updated', targets: [queryKeys.payments, queryKeys.dashboard] },
  { event: 'report:created', targets: [queryKeys.reports, queryKeys.dashboard] },
  { event: 'announcement:published', targets: [queryKeys.announcements, queryKeys.dashboard] },
  { event: 'equb:winner_drawn', targets: [queryKeys.equbs, queryKeys.dashboard] },
  { event: 'iddir:claim_approved', targets: [queryKeys.iddir, queryKeys.dashboard] },
  { event: 'room:created', targets: [queryKeys.rooms, queryKeys.dashboard] },
  { event: 'room:updated', targets: [queryKeys.rooms, queryKeys.dashboard] },
  { event: 'lost-found:created', targets: [queryKeys.lostFound, queryKeys.dashboard] },
  { event: 'lost-found:updated', targets: [queryKeys.lostFound, queryKeys.dashboard] },
];

let socket: Socket | null = null;
let currentToken: string | null = null;
let connectionState: RealtimeConnectionState = 'offline';
let authRetryAttempted = false;
let isRefreshingForSocket = false;
let isManualReconnect = false;
let unauthorizedLogoutHandler: (() => void) | null = null;

const stateListeners = new Set<(state: RealtimeConnectionState) => void>();
const handledEventIds = new Set<string>();

function resolveSocketOrigin(): string {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  if (import.meta.env.DEV && baseUrl.startsWith('/') && typeof window !== 'undefined') {
    return window.location.origin;
  }
  const configuredSocketOrigin = (import.meta.env.VITE_SOCKET_ORIGIN || '').replace(/\/+$/, '');
  if (configuredSocketOrigin) {
    return configuredSocketOrigin;
  }
  const configuredOrigin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/+$/, '');
  if (configuredOrigin) {
    return configuredOrigin;
  }
  if (/^https?:\/\//i.test(baseUrl)) {
    return new URL(baseUrl).origin;
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

function setConnectionState(next: RealtimeConnectionState): void {
  if (connectionState === next) {
    return;
  }
  connectionState = next;
  for (const listener of stateListeners) {
    listener(next);
  }
}

export function getRealtimeConnectionState(): RealtimeConnectionState {
  return connectionState;
}

export function subscribeRealtimeConnectionState(
  listener: (state: RealtimeConnectionState) => void,
): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

export function registerSocketUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedLogoutHandler = handler;
}

function getEventDedupeKey(eventName: string, payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const record = payload as Record<string, unknown>;
  if (typeof record.eventId === 'string' && record.eventId.length > 0) {
    return `${eventName}:${record.eventId}`;
  }
  const primaryId =
    typeof record.id === 'string'
      ? record.id
      : typeof record.claimId === 'string'
        ? record.claimId
        : typeof record.equbId === 'string'
          ? record.equbId
          : null;
  if (!primaryId) {
    return null;
  }
  const statusSuffix = typeof record.status === 'string' ? `:${record.status}` : '';
  return `${eventName}:${primaryId}${statusSuffix}`;
}

function markEventHandledIfNew(eventName: string, payload: unknown): boolean {
  const dedupeKey = getEventDedupeKey(eventName, payload);
  if (!dedupeKey) {
    return true;
  }
  if (handledEventIds.has(dedupeKey)) {
    return false;
  }
  if (handledEventIds.size >= MAX_HANDLED_EVENT_IDS) {
    const oldest = handledEventIds.values().next().value;
    if (oldest !== undefined) {
      handledEventIds.delete(oldest);
    }
  }
  handledEventIds.add(dedupeKey);
  return true;
}

function isSocketUnauthorizedError(err: Error): boolean {
  const dataCode = (err as Error & { data?: { code?: unknown } }).data?.code;
  if (dataCode === 'UNAUTHORIZED' || dataCode === 'TOKEN_EXPIRED') {
    return true;
  }
  const msg = (err.message || '').toLowerCase();
  return (
    msg === 'unauthorized' ||
    msg.includes('authentication error') ||
    msg.includes('invalid token') ||
    msg.includes('no token') ||
    msg.includes('jwt expired')
  );
}

/**
 * Creates or reuses the single module-level Socket.IO connection for this session.
 * Safe to invoke from auth workflows or anywhere without creating duplicate sockets.
 */
export function connectSessionSocket(accessTokenOverride?: string): void {
  const token = accessTokenOverride ?? getAccessToken();
  if (!token) {
    return;
  }

  if (socket) {
    if (currentToken !== token) {
      reconnectSocketWithToken(token);
    } else if (!socket.connected && !socket.active) {
      setConnectionState('reconnecting');
      socket.connect();
    }
    return;
  }

  currentToken = token;
  authRetryAttempted = false;
  setConnectionState('reconnecting');

  const activeSocket = io(resolveSocketOrigin(), {
    path: '/socket.io',
    auth: { token },
  });
  socket = activeSocket;

  activeSocket.on('connect', () => {
    if (socket !== activeSocket) {
      return;
    }
    authRetryAttempted = false;
    setConnectionState('connected');
    void appQueryClient.invalidateQueries({ type: 'active' });
  });

  activeSocket.on('disconnect', () => {
    if (socket !== activeSocket) {
      return;
    }
    if (isRefreshingForSocket || isManualReconnect || activeSocket.active) {
      setConnectionState('reconnecting');
      return;
    }
    setConnectionState('offline');
  });

  activeSocket.io.on('reconnect_attempt', () => {
    if (socket === activeSocket) {
      setConnectionState('reconnecting');
    }
  });

  activeSocket.io.on('reconnect_failed', () => {
    if (socket === activeSocket) {
      setConnectionState('offline');
    }
  });

  activeSocket.on('connect_error', (err: Error) => {
    if (socket !== activeSocket) {
      return;
    }

    if (isSocketUnauthorizedError(err)) {
      if (authRetryAttempted) {
        disconnectSessionSocket();
        unauthorizedLogoutHandler?.();
        return;
      }

      authRetryAttempted = true;
      isRefreshingForSocket = true;
      setConnectionState('reconnecting');
      activeSocket.disconnect();

      void refreshSessionSingleFlight()
        .then((refreshed) => {
          if (socket !== activeSocket) {
            return;
          }
          currentToken = refreshed.accessToken;
          activeSocket.auth = { token: refreshed.accessToken };
          activeSocket.connect();
        })
        .catch(() => {
          disconnectSessionSocket();
          unauthorizedLogoutHandler?.();
        })
        .finally(() => {
          isRefreshingForSocket = false;
        });
      return;
    }

    setConnectionState(activeSocket.active ? 'reconnecting' : 'offline');
  });

  for (const { event, targets } of EVENT_QUERY_INVALIDATIONS) {
    activeSocket.on(event, (payload: unknown) => {
      if (!markEventHandledIfNew(event, payload)) {
        return;
      }
      for (const queryKey of targets) {
        void appQueryClient.invalidateQueries({ queryKey });
      }
    });
  }

  activeSocket.onAny((eventName: string) => {
    if (!isCapabilityEnabled('notifications') || eventName === 'chat:typing') {
      return;
    }
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.notifications });
  });
}

export function reconnectSocketWithToken(newAccessToken: string): void {
  if (!socket) {
    return;
  }
  currentToken = newAccessToken;
  socket.auth = { token: newAccessToken };

  if (isRefreshingForSocket) {
    return;
  }

  isManualReconnect = true;
  setConnectionState('reconnecting');
  socket.disconnect();
  socket.connect();
  isManualReconnect = false;
}

export function disconnectSessionSocket(): void {
  if (socket) {
    socket.off();
    socket.io.off();
    socket.disconnect();
    socket = null;
  }
  currentToken = null;
  authRetryAttempted = false;
  isRefreshingForSocket = false;
  isManualReconnect = false;
  handledEventIds.clear();
  setConnectionState('offline');
}
