import { availabilityChange } from './availabilityChange';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { apiClient } from '../../services/api/apiClient';
import { socketService } from '../../services/socket/socketService';
import { useSettingsStore } from '../settings/settingsStore';
import { availabilityPreference, startBackgroundAvailability, stopBackgroundAvailability } from './backgroundAvailability';

export function WorkerBackgroundAvailability({ userId }) {
  const router = useRouter();
  const seenOrders = useRef(new Set());
  useEffect(() => {
    let active = true;
    let generation = 0;
    seenOrders.current = new Set();
    const restore = async () => {
      if (!userId || AppState.currentState !== 'active') return;
      if (availabilityChange.pending) return;
      const version = availabilityChange.version;
      const request = ++generation;
      try {
        const response = await apiClient.get('/workers/me');
        if (!active || request !== generation || availabilityChange.pending || version !== availabilityChange.version) return;
        if ((response?.data || response)?.isOnline) await startBackgroundAvailability(userId);
        else await stopBackgroundAvailability();
      } catch { /* Offline connectivity must not reset availability. */ }
    };
    const notifyOrder = async order => {
      if (AppState.currentState === 'active' || !order?.orderId || seenOrders.current.has(order.orderId)) return;
      const preference = await availabilityPreference();
      if (!active || preference?.userId !== userId) return;
      seenOrders.current.add(order.orderId);
      if (seenOrders.current.size > 200) seenOrders.current.delete(seenOrders.current.values().next().value);
      const { settings } = useSettingsStore.getState();
      const sound = settings.notificationSound !== false;
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Có công việc mới gần bạn',
            body: order.service?.name || 'Mở FixGo để xem và nhận công việc phù hợp.',
            sound: sound ? 'default' : undefined,
            data: { kind: 'worker-order', orderId: order.orderId },
          },
          trigger: { channelId: sound ? 'worker-orders' : 'worker-orders-silent' },
        });
      } catch { /* A blocked OS notification does not reject the incoming order. */ }
    };
    void restore();
    const appState = AppState.addEventListener('change', state => { if (state === 'active') void restore(); });
    socketService.on('connect', restore);
    socketService.on('order.new', notifyOrder);
    return () => {
      active = false;
      ++generation;
      appState.remove();
      socketService.off('connect', restore);
      socketService.off('order.new', notifyOrder);
      // A screen transition must not stop the OS service.
    };
  }, [userId]);
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      if (response.notification.request.content.data?.kind === 'worker-order') router.push('/(worker)/(tabs)');
    });
    return () => subscription.remove();
  }, [router]);
  return null;
}
