import { useEffect, useRef, useState } from 'react';
import { workerServiceRequestsService as api } from '../services/workerServiceRequests.service';
import { socketService } from '../../../services/socket/socketService';
import { WORKER_SERVICE_SOCKET_EVENT } from '../constants';

export function usePendingServiceRequestCount() {
  const [count, setCount] = useState(null);
  const generation = useRef(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const request = ++generation.current;
      try {
        const result = await api.list({ status: 'PENDING', limit: 1 });
        if (active && request === generation.current) setCount(result.stats?.PENDING ?? result.pagination?.total ?? null);
      } catch {
        if (active && request === generation.current) setCount(null);
      }
    };
    load();
    socketService.connect();
    socketService.on(WORKER_SERVICE_SOCKET_EVENT, load);
    socketService.on('connect', load);
    return () => {
      active = false;
      socketService.off(WORKER_SERVICE_SOCKET_EVENT, load);
      socketService.off('connect', load);
    };
  }, []);
  return count;
}
