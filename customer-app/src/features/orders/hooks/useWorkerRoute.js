import { useEffect, useRef, useState } from 'react';
import { routingService, isValidCoordinate } from '../../../services/api/routingService';

export function useWorkerRoute(origin, destination, enabled, scope) {
  const latest = useRef(origin); latest.current = origin;
  const [route, setRoute] = useState(null);
  const valid = enabled && isValidCoordinate(origin) && isValidCoordinate(destination);
  useEffect(() => {
    setRoute(null);
    if (!valid) return;
    let alive = true;
    let controller;
    let version = 0;
    const update = async () => {
      const attempt = ++version;
      controller?.abort(); controller = new AbortController();
      const result = await routingService.getRoute(latest.current, destination, controller.signal);
      if (alive && attempt === version) setRoute(result);
    };
    void update();
    const timer = setInterval(update, 10000);
    return () => { alive = false; controller?.abort(); clearInterval(timer); };
  }, [valid, destination?.latitude, destination?.longitude, scope]);
  return valid ? route : null;
}
