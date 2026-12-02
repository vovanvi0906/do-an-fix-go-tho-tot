import { routingService, coordinateFrom } from '../src/services/api/routingService';
import { getTrackingMapHtml } from '../src/components/trackingMapHtml';
const origin = { latitude: 10.8, longitude: 106.7 };
const destination = { latitude: 10.9, longitude: 106.8 };
const originalFetch = global.fetch;
beforeEach(() => { global.fetch = jest.fn(); });
afterEach(() => { global.fetch = originalFetch; });
it('draws returned road geometry and derives ETA from the route', async () => {
  global.fetch.mockResolvedValue({ ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 2400, duration: 420,
    geometry: { coordinates: [[106.7, 10.8], [106.72, 10.85], [106.8, 10.9]] } }] }) });
  const route = await routingService.getRoute(origin, destination);
  expect(route).toMatchObject({ coordinates: [[10.8, 106.7], [10.85, 106.72], [10.9, 106.8]], distanceKm: 2.4, durationMin: 7 });
  expect(global.fetch.mock.calls[0][0]).toContain('106.7,10.8;106.8,10.9?overview=full&geometries=geojson');
});
it.each([null, { latitude: 91, longitude: 106 }, { latitude: NaN, longitude: 106 }])('does not request routes for missing or invalid GPS', async point => {
  expect(await routingService.getRoute(point, destination)).toBeNull();
  expect(global.fetch).not.toHaveBeenCalled();
});
it('never fabricates a straight line or ETA on network failure', async () => {
  global.fetch.mockRejectedValue(new Error('offline'));
  expect(await routingService.getRoute(origin, destination)).toBeNull();
});
it('rejects no-route and invalid road geometry', async () => {
  global.fetch.mockResolvedValue({ ok: true, json: async () => ({ code: 'NoRoute' }) });
  expect(await routingService.getRoute(origin, destination)).toBeNull();
  global.fetch.mockResolvedValue({ ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 100, duration: 30, geometry: { coordinates: [[106, 10]] } }] }) });
  expect(await routingService.getRoute(origin, destination)).toBeNull();
});
it('accepts zero coordinates but keeps missing fields unknown', () => {
  expect(coordinateFrom(0, 0)).toEqual({ latitude: 0, longitude: 0 });
  expect(coordinateFrom(null, null)).toBeNull();
});
it('map does not substitute a straight line or a worker location when absent', () => {
  const html = getTrackingMapHtml(10.8, 106.7, null, null, '[]');
  expect(html).toContain('var coords = [];');
  expect(html).toContain('if (coords.length >= 2) L.polyline');
  expect(html).toContain('if (null !== null && null !== null) L.marker');
});
