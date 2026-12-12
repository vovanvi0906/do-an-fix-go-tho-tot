import { useCallback, useEffect, useState } from 'react';
import apiClient from '../services/api/client';
import { socketService } from '../services/socket/socketService';

export function useSidebarBadges() {
  const [badges, setBadges] = useState({});

  const refreshBadges = useCallback(async () => {
    try {
      const res = await apiClient.get('/admin/sidebar-badges');
      const payload = res.data?.data || res.data || {};
      if (payload && typeof payload === 'object') setBadges(payload);
    } catch {
      // Keep sidebar usable if badge summary temporarily fails
    }
  }, []);

  useEffect(() => {
    refreshBadges();
    socketService.connect();
    socketService.joinAdminRoom();

    const events = [
      'worker:registered',
      'worker-service:updated',
      'wallet:updated',
      'bank-account:updated',
      'order.status',
      'order:status_changed',
      'support:ticket-updated',
      'face-review:updated',
    ];
    events.forEach((ev) => socketService.on(ev, refreshBadges));
    const timer = setInterval(refreshBadges, 45000);

    return () => {
      events.forEach((ev) => socketService.off(ev, refreshBadges));
      clearInterval(timer);
    };
  }, [refreshBadges]);

  return { badges, refreshBadges };
}
