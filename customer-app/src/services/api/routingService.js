// OSRM returns the recommended fastest road route, not a straight-line estimate.
export const isValidCoordinate = (point) => !!point &&
  typeof point.latitude === 'number' && Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
  typeof point.longitude === 'number' && Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;

export function coordinateFrom(latitude, longitude) {
  if (latitude == null || longitude == null || latitude === '' || longitude === '') return null;
  const point = { latitude: Number(latitude), longitude: Number(longitude) };
  return isValidCoordinate(point) ? point : null;
}

export const supportsTravelMode = (mode) =>
  mode !== "MOTORCYCLE" || !!process.env.EXPO_PUBLIC_MOTORCYCLE_ROUTING_URL;
export const routingService = {
  async getRoute(origin, destination, signal, mode = "CAR") {
    if (!supportsTravelMode(mode)) return null;
    if (!isValidCoordinate(origin) || !isValidCoordinate(destination) || signal?.aborted) return null;
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort);
    const timeout = setTimeout(abort, 8000);
    try {
      const base =
        mode === "MOTORCYCLE"
          ? process.env.EXPO_PUBLIC_MOTORCYCLE_ROUTING_URL
          : process.env.EXPO_PUBLIC_ROUTING_URL || 'https://router.project-osrm.org/route/v1/driving';
      const url = `${base}/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson&alternatives=false&steps=false`;
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return null;
      const data = await response.json();
      const route = data.code === 'Ok' ? data.routes?.[0] : null;
      const points = route?.geometry?.coordinates;
      if (!Array.isArray(points) || points.length < 2 ||
        !points.every(
          (p) => Array.isArray(p) && isValidCoordinate({ longitude: p[0], latitude: p[1] }),
        ) ||
        !Number.isFinite(route.distance) || route.distance < 0 || !Number.isFinite(route.duration) || route.duration < 0) return null;
      const distanceKm = Math.round(route.distance / 100) / 10;
      const durationMin = Math.max(1, Math.ceil(route.duration / 60));
      return { coordinates: points.map(([lng, lat]) => [lat, lng]), distanceKm, durationMin,
        formattedEta: `Khoảng ${durationMin} phút · ${distanceKm.toLocaleString('vi-VN')} km`,
      };
    } catch (_) { return null; }
    finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort); }
  },
};
