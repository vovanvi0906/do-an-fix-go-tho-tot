import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { socketService } from '../../../services/socket/socketService';
import { WORKER_SERVICE_SOCKET_EVENT } from '../constants/serviceStatus';

const MESSAGES = {
  WORKER_SERVICE_APPROVED: (e) => ['Dịch vụ đã được duyệt', `Dịch vụ ${e.serviceName || ''} đã được duyệt. Bạn có thể nhận công việc thuộc dịch vụ này khi đủ điều kiện.`],
  WORKER_SERVICE_REJECTED: (e) => ['Dịch vụ bị từ chối', `Dịch vụ ${e.serviceName || ''} chưa được duyệt.${e.reason ? ` Lý do: ${e.reason}` : ''}`],
};

// In-app notice over the existing /orders socket (user:<id> room), deduplicated by eventId.
export function useWorkerServiceNotifications(userId) {
  const router = useRouter();
  const seen = useRef(new Set());
  useEffect(() => {
    if (!userId) return undefined;
    seen.current = new Set();
    const handler = (event) => {
      const build = MESSAGES[event?.type];
      if (!build || !event.eventId || seen.current.has(event.eventId)) return;
      seen.current.add(event.eventId);
      const [title, message] = build(event);
      Alert.alert(title, message, [
        { text: 'Đóng', style: 'cancel' },
        { text: 'Xem dịch vụ', onPress: () => router.push('/(worker)/services') },
      ]);
    };
    socketService.on(WORKER_SERVICE_SOCKET_EVENT, handler);
    return () => socketService.off(WORKER_SERVICE_SOCKET_EVENT, handler);
  }, [userId, router]);
}
