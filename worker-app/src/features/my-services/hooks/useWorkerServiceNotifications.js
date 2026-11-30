import { useEffect, useRef, useState, useCallback } from 'react';
import { socketService } from '../../../services/socket/socketService';
import { WORKER_SERVICE_SOCKET_EVENT } from '../constants/serviceStatus';

const REVIEW_EVENTS = new Set(['WORKER_SERVICE_APPROVED', 'WORKER_SERVICE_REJECTED']);

// Queue review notices so bulk decisions never overwrite an earlier notification.
export function useWorkerServiceNotifications(userId) {
  const [queue, setQueue] = useState([]);
  const seen = useRef(new Set());
  useEffect(() => {
    setQueue([]);
    seen.current = new Set();
    if (!userId) return undefined;
    const handler = (event) => {
      if (!REVIEW_EVENTS.has(event?.type) || !event.eventId || seen.current.has(event.eventId)) return;
      seen.current.add(event.eventId);
      setQueue(previous => [...previous, { userId, event }]);
    };
    socketService.on(WORKER_SERVICE_SOCKET_EVENT, handler);
    return () => socketService.off(WORKER_SERVICE_SOCKET_EVENT, handler);
  }, [userId]);
  const dismiss = useCallback(() => setQueue(previous => previous.slice(1)), []);
  const clear = useCallback(() => setQueue([]), []);
  return { notification: queue[0]?.userId === userId ? queue[0].event : null, dismiss, clear };
}
