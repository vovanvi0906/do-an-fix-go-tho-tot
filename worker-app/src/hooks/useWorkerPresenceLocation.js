import { AppState } from 'react-native';
import { useEffect } from 'react';
import * as Location from 'expo-location';
import { socketService } from '../services/socket/socketService';

/** Emits periodic GPS presence pings while an idle worker stays online. */
export function useWorkerPresenceLocation(isOnline, hasActiveOrder) {
  useEffect(() => {
    if (!isOnline || hasActiveOrder) return undefined;

    let cancelled = false;
    const sendPresence = async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== 'granted' || cancelled) return;
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled || !pos?.coords) return;
        socketService.emit('worker:presence_location', {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      } catch (_err) {
        // Ignore transient GPS read errors
      }
    };

    void sendPresence();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void sendPresence(); });
    const timer = setInterval(sendPresence, 15000);
    return () => {
      cancelled = true;
      subscription.remove();
      clearInterval(timer);
    };
  }, [isOnline, hasActiveOrder]);
}
