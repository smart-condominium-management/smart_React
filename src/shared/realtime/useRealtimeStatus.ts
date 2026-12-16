import { useSyncExternalStore } from 'react';
import {
  getRealtimeConnectionState,
  subscribeRealtimeConnectionState,
  type RealtimeConnectionState,
} from './socketClient';

export function useRealtimeStatus(): RealtimeConnectionState {
  return useSyncExternalStore(
    subscribeRealtimeConnectionState,
    getRealtimeConnectionState,
    getRealtimeConnectionState,
  );
}
