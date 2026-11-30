import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { socketService } from '../../../services/socket/socketService';
import { workerServicesApi } from '../services/workerServicesApi';
import { WORKER_SERVICE_SOCKET_EVENT } from '../constants/serviceStatus';

// Review outcomes from the backend audit trail; refetched on focus, reconnect and review events.
export function useServiceEvents() {
  const [state, setState] = useState({ data: null, error: '' });
  const [page, setPage] = useState(1);
  const sequence = useRef(0);
  const load = useCallback(async () => {
    const request = ++sequence.current;
    try {
      const res = await workerServicesApi.events(page);
      if (!Array.isArray(res?.items)) throw new Error('invalid');
      if (request === sequence.current) setState({ data: res, error: '' });
    } catch {
      if (request === sequence.current) setState((s) => ({ ...s, error: 'Chưa tải được thông báo dịch vụ.' }));
    }
  }, [page]);
  useFocusEffect(useCallback(() => {
    load();
    socketService.on(WORKER_SERVICE_SOCKET_EVENT, load);
    socketService.on('connect', load);
    return () => {
      sequence.current += 1;
      socketService.off(WORKER_SERVICE_SOCKET_EVENT, load);
      socketService.off('connect', load);
    };
  }, [load]));
  return { ...state, page, setPage, reload: load };
}
