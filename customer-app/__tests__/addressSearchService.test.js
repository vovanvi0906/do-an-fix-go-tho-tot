import * as Location from 'expo-location';
import { apiClient } from '../src/services/api/apiClient';
import {
  searchBookingAddresses,
  resolveBookingAddress,
  reverseBookingAddress,
} from '../src/features/booking/services/addressSearchService';
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { post: jest.fn() } }));
jest.mock('expo-location', () => ({ geocodeAsync: jest.fn() }));
beforeEach(() => jest.clearAllMocks());
it('searches through the backend and resolves only the explicitly selected result', async () => {
  apiClient.post.mockResolvedValueOnce({
    success: true,
    data: { provider: 'vietmap', results: [{ referenceId: 'auto:306', label: '306 Lê Đức Thọ' }] },
  });
  const data = await searchBookingAddresses('306 Lê Đức Thọ', { lat: 10.84, lng: 106.68 });
  expect(apiClient.post).toHaveBeenCalledWith(
    '/maps/search',
    { text: '306 Lê Đức Thọ', lat: 10.84, lng: 106.68 },
    expect.anything(),
  );
  expect(apiClient.post).toHaveBeenCalledTimes(1);
  apiClient.post.mockResolvedValueOnce({
    data: { provider: 'vietmap', lat: 10.84, lng: 106.68, label: '306 Lê Đức Thọ' },
  });
  await expect(resolveBookingAddress(data.results[0])).resolves.toMatchObject({
    lat: 10.84,
    lng: 106.68,
  });
});
it('labels the device fallback as unverified only when the provider has not been configured', async () => {
  apiClient.post.mockRejectedValueOnce({ code: 'GEOCODING_NOT_CONFIGURED' });
  Location.geocodeAsync.mockResolvedValueOnce([{ latitude: 10.84, longitude: 106.68 }]);
  const data = await searchBookingAddresses('306 Lê Đức Thọ');
  expect(data.provider).toBe('device');
  expect(data.results[0].unverified).toBe(true);
  apiClient.post.mockRejectedValueOnce({ code: 'GEOCODING_UNAVAILABLE', message: 'quota' });
  await expect(searchBookingAddresses('306 Lê Đức Thọ')).rejects.toMatchObject({
    code: 'GEOCODING_UNAVAILABLE',
  });
  expect(Location.geocodeAsync).toHaveBeenCalledTimes(1);
});
it('cancels late native search results and validates selected coordinates', async () => {
  const controller = new AbortController();
  apiClient.post.mockRejectedValueOnce({ code: 'GEOCODING_NOT_CONFIGURED' });
  Location.geocodeAsync.mockImplementationOnce(async () => {
    controller.abort();
    return [{ latitude: 10.84, longitude: 106.68 }];
  });
  await expect(
    searchBookingAddresses('306 Lê Đức Thọ', null, controller.signal),
  ).rejects.toMatchObject({ code: 'ERR_CANCELED' });
  apiClient.post.mockResolvedValueOnce({ data: { lat: 999, lng: 106.68 } });
  await expect(resolveBookingAddress({ referenceId: 'auto:bad' })).rejects.toThrow('tọa độ');
});
it('passes map coordinates to the backend reverse service', async () => {
  apiClient.post.mockResolvedValueOnce({
    data: { provider: 'vietmap', results: [{ label: '306 Lê Đức Thọ' }] },
  });
  await expect(reverseBookingAddress({ lat: 10.84, lng: 106.68 })).resolves.toMatchObject({
    provider: 'vietmap',
  });
  expect(apiClient.post).toHaveBeenCalledWith(
    '/maps/reverse',
    { lat: 10.84, lng: 106.68 },
    expect.anything(),
  );
});
