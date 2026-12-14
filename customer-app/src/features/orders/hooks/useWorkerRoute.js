import { useCallback, useEffect, useRef, useState } from 'react';
import { routingService, isValidCoordinate,
  supportsTravelMode,
} from '../../../services/api/routingService';
import { distanceBetween, distanceToRoute } from "./travelGeometry";

export function useWorkerRoute(origin, destination, enabled, scope,
  mode = "CAR",
  capturedAt,
) {
  const latest = useRef({ origin, capturedAt }); latest.current = { origin, capturedAt };
  const [route, setRoute] = useState(null),
    [retryVersion, setRetryVersion] = useState(0);
  const retry = useCallback(() => setRetryVersion((value) => value + 1), []);
  const valid = enabled && isValidCoordinate(origin) && isValidCoordinate(destination);
  useEffect(() => {
    setRoute(null);
    if (!valid || !supportsTravelMode(mode)) return;
    let alive = true,
      controller,
      previous,
      previousOrigin,
      lastAttempt = 0,
      lastSuccess = 0;
    const update = async (force = false) => {
      const { origin: point, capturedAt: timestamp } = latest.current;
      if (timestamp && Date.now() - new Date(timestamp).getTime() > 60000)
        return;
      const moved = distanceBetween(previousOrigin, point);
      const now = Date.now();
      if (
        !force &&
        (now - lastAttempt < 10000 ||
          (previous &&
            moved < 50 &&
            distanceToRoute(point, previous.coordinates) < 60 &&
            (moved < 10 || now - lastSuccess < 60000)))
      )
        return;
      lastAttempt = now;
      controller?.abort(); controller = new AbortController();
      const result = await routingService.getRoute(
        point, destination, controller.signal,
        mode,
      );
      if (!alive) return;
      if (result) {
        previous = result;
        previousOrigin = point;
        lastSuccess = now;
      } else previous = null;
      setRoute(result ? { ...result, calculatedAt: now } : null);
    };
    void update(true);
    const timer = setInterval(() => void update(), 10000);
    return () => { alive = false; controller?.abort(); clearInterval(timer); };
  }, [valid, destination?.latitude, destination?.longitude, scope,
    mode,
    retryVersion,
  ]);
  return valid ? { ...route, supported: supportsTravelMode(mode), retry }
    : null;
}
