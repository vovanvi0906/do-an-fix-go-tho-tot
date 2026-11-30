import { useEffect, useRef } from 'react';
import { AppState, Vibration } from 'react-native';
import { Audio } from 'expo-av';
import { useSettingsStore } from './settingsStore';

// Feedback only: never gates receipt, popup, countdown or business events.
export function useIncomingOrderAlert(orderId, userId) {
  const { settings, loading, error, load } = useSettingsStore();
  const seen = useRef(new Set());
  useEffect(() => { seen.current.clear(); }, [userId]);
  useEffect(() => { if (loading) void load(); }, [loading, load]);
  useEffect(() => {
    if (!orderId || !userId || loading || error || AppState.currentState !== 'active' || seen.current.has(orderId)) return;
    seen.current.add(orderId);
    if (seen.current.size > 200) seen.current.delete(seen.current.values().next().value);
    let cancelled = false;
    let sound;
    if (settings.newOrderVibration) Vibration.vibrate(400);
    if (settings.notificationSound) {
      void (async () => {
        try {
          await Audio.setAudioModeAsync({ playsInSilentModeIOS: false, shouldDuckAndroid: true, staysActiveInBackground: false });
          if (cancelled) return;
          const result = await Audio.Sound.createAsync(require('../../../assets/sounds/new-order.wav'), { shouldPlay: false });
          sound = result.sound;
          if (cancelled) { await sound.unloadAsync(); return; }
          await sound.playAsync();
        } catch { /* An unavailable audio device must never interrupt an offer. */ }
      })();
    }
    const stop = () => {
      cancelled = true;
      Vibration.cancel();
      if (sound) void sound.unloadAsync().catch(() => {});
    };
    const subscription = AppState.addEventListener('change', state => { if (state !== 'active') stop(); });
    return () => { subscription.remove(); stop(); };
  }, [orderId, userId, loading, error, settings.notificationSound, settings.newOrderVibration]);
}
