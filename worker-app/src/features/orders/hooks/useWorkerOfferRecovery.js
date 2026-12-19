import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { apiClient } from '../../../services/api/apiClient';
import { socketService } from '../../../services/socket/socketService';
import { workerOfferRemaining } from '../utils/workerOffer';

export function useWorkerOfferRecovery(enabled, seen, onOffer) {
  useFocusEffect(useCallback(() => {
    if (!enabled) return;
    let active = true;
    let pending = false;
    const recover = async () => {
      if (!active || pending || AppState.currentState !== 'active') return;
      pending = true;
      try {
        const response = await apiClient.get('/orders/worker/offers');
        const offers = response?.data;
        if (!active || !Array.isArray(offers)) return;
        const offer = offers.find(item => item.orderId && workerOfferRemaining(item) > 0 && !seen.current.has(item.orderId));
        if (offer) {
          seen.current.add(offer.orderId);
          onOffer(offer);
        }
      } catch { /* Reconnect and the next poll recover transient failures. */ }
      finally { pending = false; }
    };
    void recover();
    const timer = setInterval(recover, 10000);
    const appState = AppState.addEventListener('change', state => { if (state === 'active') void recover(); });
    socketService.on('connect', recover);
    return () => {
      active = false;
      clearInterval(timer);
      appState.remove();
      socketService.off('connect', recover);
    };
  }, [enabled, seen, onOffer]));
}
