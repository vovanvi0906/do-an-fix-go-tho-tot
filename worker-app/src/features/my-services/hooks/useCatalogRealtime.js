import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { socketService } from '../../../services/socket/socketService';

const CATALOG_EVENTS = ['catalog:updated', 'service.updated', 'category.updated', 'connect'];

/**
 * Subscribe to real-time catalog/price updates via Socket.IO and AppState foreground transitions.
 */
export function useCatalogRealtime(onRefresh, enabled = true, debounceMs = 100) {
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;

  useEffect(() => {
    if (!enabled) return undefined;

    let timer = null;
    let prevState = AppState.currentState;

    const triggerRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        refreshRef.current?.();
      }, debounceMs);
    };

    const handleAppState = (nextState) => {
      if (prevState !== 'active' && nextState === 'active') triggerRefresh();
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
