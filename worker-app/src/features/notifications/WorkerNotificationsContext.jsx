import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { socketService } from '../../services/socket/socketService';
import { notificationService } from './notificationService';
const Context = createContext({
  unreadCount: 0,
  revision: 0,
  banner: null,
  dismiss: () => {},
  refresh: async () => {},
});
export function WorkerNotificationsProvider({
  userId,
  refreshProfile,
  children,
}) {
  const [unreadCount, setUnreadCount] = useState(0),
    [revision, setRevision] = useState(0),
    [banner, setBanner] = useState(null);
  const generation = useRef(0),
    latestId = useRef(null),
    pending = useRef(null),
    dismissTimer = useRef(null),
    profileRefresh = useRef(refreshProfile);
  profileRefresh.current = refreshProfile;
  const dismiss = useCallback(() => {
    clearTimeout(dismissTimer.current);
    setBanner(null);
  }, []);
  const refresh = useCallback(
    async (live = false) => {
      pending.current?.abort();
      const controller = new AbortController();
      pending.current = controller;
      const attempt = ++generation.current;
      try {
        const data = await notificationService.list(
          { page: 1, limit: 1, category: 'ALL' },
          controller.signal,
        );
        if (attempt !== generation.current || controller.signal.aborted) return;
        setUnreadCount(data.unreadCount || 0);
        setRevision((value) => value + 1);
        const newest = data.items?.[0];
        if (
          live &&
          newest &&
          !newest.readAt &&
          newest.id !== latestId.current &&
          AppState.currentState === 'active'
        ) {
          clearTimeout(dismissTimer.current);
          setBanner(newest);
          dismissTimer.current = setTimeout(() => setBanner(null), 8000);
        }
        latestId.current = newest?.id || null;
      } catch {
        /* Inbox screen exposes connection errors; keep the last known count. */
      }
    },
    [userId],
  );
  useEffect(() => {
    const change = (event) => {
      void refresh(true);
      if (event?.profileChanged) void profileRefresh.current?.();
    };
    const connect = () => {
      void refresh();
    };
    void refresh();
    socketService.connect();
    socketService.on('worker-notifications:changed', change);
    socketService.on('connect', connect);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        socketService.connect();
        void refresh();
      }
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        socketService.connect();
        void refresh();
      }
    }, 30000);
    return () => {
      generation.current++;
      pending.current?.abort();
      clearTimeout(dismissTimer.current);
      clearInterval(timer);
      listener.remove();
      socketService.off('worker-notifications:changed', change);
      socketService.off('connect', connect);
    };
  }, [refresh]);
  return (
    <Context.Provider
      value={{ unreadCount, revision, banner, dismiss, refresh }}
    >
      {children}
    </Context.Provider>
  );
}
export const useWorkerNotifications = () => useContext(Context);
