import { useState, useEffect, useCallback } from 'react';
import {
  getTravelState,
  subscribeTravel,
  startTravelTracking,
  stopTravelTracking,
  enableTravelBackground,
} from "../features/travel/travelTracking";

// Ownership belongs to the authenticated worker layout, not a particular screen.
export function useWorkerLocationTracker(orderId, userId) {
  const [state, setState] = useState(getTravelState);
  useEffect(() => subscribeTravel(setState), []);

  const startTracking = useCallback(
    () => startTravelTracking(orderId, userId, true), [orderId, userId],
  );

  const stopTracking = useCallback(() => stopTravelTracking(), []);

  return {
    ...state,
    isTracking: state.orderId === orderId && state.isTracking, currentLocation: state.orderId === orderId ? state.currentLocation : null, startTracking, stopTracking,
    enableBackground: enableTravelBackground,
  };
}

