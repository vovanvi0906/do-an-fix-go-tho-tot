import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { socketService } from '../../../services/socket/socketService';

const CATALOG_EVENTS = [
  'catalog:updated',
  'service.updated',
  'category.updated',
  'connect',
] as const;

/**
 * Subscribe to real-time catalog/price updates via Socket.IO and AppState foreground transitions.
 */
export function useCatalogRealtime(
  onRefresh: () => void,
  enabled = true,
  debounceMs = 100,
) {
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;

  useEffect(() => {
    if (!enabled) return undefined;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let prevState: AppStateStatus = AppState.currentState;

    const triggerRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        refreshRef.current?.();
      }, debounceMs);
    };

    const handleAppState = (nextState: AppStateStatus) => {
      if (prevState !== 'active' && nextState === 'active') {
        triggerRefresh();
      }
      prevState = nextState;
    };

    try {
      socketService?.connect?.();
      CATALOG_EVENTS.forEach((event) => socketService?.on?.(event, triggerRefresh));
    } catch {}

    const subscription = AppState?.addEventListener?.('change', handleAppState);

    return () => {
      if (timer) clearTimeout(timer);
      try {
        CATALOG_EVENTS.forEach((event) => socketService?.off?.(event, triggerRefresh));
      } catch {}
      subscription?.remove?.();
    };
  }, [enabled, debounceMs]);
}
