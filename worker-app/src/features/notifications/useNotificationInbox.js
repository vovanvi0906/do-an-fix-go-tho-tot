import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { notificationService } from './notificationService';
import { useWorkerNotifications } from './WorkerNotificationsContext';
export function useNotificationInbox(category, unreadOnly) {
  const shared = useWorkerNotifications(),
    [page, setPage] = useState(1),
    [data, setData] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const [actionError, setActionError] = useState(''),
    [busy, setBusy] = useState(false);
  const generation = useRef(0),
    pending = useRef(null),
    currentScope = useRef(null);
  const reload = useCallback(async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const attempt = ++generation.current;
    setLoading(true);
    setError('');
    const scope = JSON.stringify([category, unreadOnly, page]);
    if (scope !== currentScope.current) {
      currentScope.current = scope;
      setData(null);
    }
    try {
      const result = await notificationService.list(
        {
          category,
          unreadOnly: unreadOnly ? 'true' : 'false',
          page,
          limit: 20,
        },
        controller.signal,
      );
      if (attempt === generation.current) setData(result);
    } catch (e) {
      if (attempt === generation.current && !controller.signal.aborted)
        setError(e.friendlyMessage || e.message || 'Không tải được thông báo.');
    } finally {
      if (attempt === generation.current) setLoading(false);
    }
  }, [category, unreadOnly, page]);
  useFocusEffect(
    useCallback(() => {
      void reload();
      return () => {
        generation.current++;
        pending.current?.abort();
      };
    }, [reload, shared.revision]),
  );
  const markRead = useCallback(
    async (item) => {
      if (item.readAt) return;
      setActionError('');
      try {
        await notificationService.read(item.id);
        await shared.refresh();
        await reload();
      } catch {
        setActionError(
          'Chưa lưu được trạng thái đã đọc. Bạn có thể thử lại khi có kết nối.',
        );
      }
    },
    [shared.refresh, reload],
  );
  const readAll = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      await notificationService.readAll();
      await shared.refresh();
      await reload();
    } catch {
      setActionError('Chưa đánh dấu được thông báo đã đọc. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }, [busy, shared.refresh, reload]);
  return {
    data,
    loading,
    error,
    actionError,
    busy,
    reload,
    page,
    setPage,
    markRead,
    readAll,
  };
}
