import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { socketService } from '../../../services/socket/socketService';

/**
 * Subscribes to backend worker availability/location socket events
 * and foreground state changes to refresh nearby workers in realtime.
 */
export function useNearbyWorkersRealtime(onRefresh: () => void) {
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;

  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const triggerRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        refreshRef.current?.();
      }, 200);
    };

    try {
      socketService.connect?.();
    } catch {
      // Ignore connection errors for unauthenticated guests
    }

    socketService.on('workers:nearby_changed', triggerRefresh);
    socketService.on('worker:status_changed', triggerRefresh);

    const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        refreshRef.current?.();
      }
    });

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      socketService.off('workers:nearby_changed', triggerRefresh);
      socketService.off('worker:status_changed', triggerRefresh);
      appStateSub.remove();
    };
  }, []);
}
