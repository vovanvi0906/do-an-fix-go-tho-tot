import { useEffect, useRef } from 'react';

import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { usePathname, useRouter } from 'expo-router';
import { socketService } from '../../../services/socket/socketService';
import { SUPPORT_SOCKET_EVENT, TICKET_STATUS } from '../constants/statuses';

const TITLES = {
  SUPPORT_TICKET_REPLIED: (e) => [`FixGo Hỗ trợ đã phản hồi`, `Yêu cầu ${e.ticketCode} có phản hồi mới.`],
  SUPPORT_TICKET_STATUS_UPDATED: (e) => [
    'Cập nhật yêu cầu hỗ trợ',
    `Yêu cầu ${e.ticketCode}: ${TICKET_STATUS[e.status]?.label || e.status}.`,
  ],
};

// In-app notification over the existing /orders socket (user:<id> room). Deduplicated by eventId.
// Background push is NOT provided by this listener.
export function useSupportNotificationListener(userId) {
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
  const seen = useRef(new Set());
  path.current = pathname;
  useEffect(() => {
    if (!userId) return undefined;
    seen.current = new Set();
    const handler = (event) => {
      const build = TITLES[event?.type];
      if (!build || !event.eventId || seen.current.has(event.eventId)) return;
      seen.current.add(event.eventId);
      if (path.current?.includes(`/support/${event.ticketId}`)) return; // detail screen refreshes itself
      const [title, message] = build(event);
      Alert.alert(title, message, [
        { text: 'Để sau', style: 'cancel' },
        { text: 'Xem', onPress: () => router.push(`/(worker)/support/${event.ticketId}`) },
      ]);
    };
    socketService.on(SUPPORT_SOCKET_EVENT, handler);
    return () => socketService.off(SUPPORT_SOCKET_EVENT, handler);
  }, [userId, router]);
}
