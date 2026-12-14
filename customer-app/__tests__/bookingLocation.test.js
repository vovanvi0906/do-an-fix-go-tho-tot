import * as Location from 'expo-location';
import { resolveBookingLocation } from '../src/features/booking/services/bookingLocation';
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
  Accuracy: { High: 1, Balanced: 3 },
}));
beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers();
  Location.hasServicesEnabledAsync.mockResolvedValue(true);
  Location.getLastKnownPositionAsync.mockResolvedValue(null);
});
afterEach(() => jest.useRealTimers());
it('does not read GPS when permission is denied and distinguishes a blocked permission', async () => {
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
  await expect(resolveBookingLocation()).rejects.toThrow('cho phép truy cập vị trí');
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  Location.requestForegroundPermissionsAsync.mockResolvedValue({
    status: 'denied',
    canAskAgain: false,
  });
  await expect(resolveBookingLocation()).rejects.toMatchObject({ code: 'PERMISSION_BLOCKED' });
});
it('explains when location services are disabled rather than waiting for GPS timeout', async () => {
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.hasServicesEnabledAsync.mockResolvedValue(false);
  await expect(resolveBookingLocation()).rejects.toMatchObject({ code: 'GPS_DISABLED' });
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
});
it('times out stalled GPS and allows a successful subsequent attempt', async () => {
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.getCurrentPositionAsync.mockImplementationOnce(() => new Promise(() => {}));
  const failed = expect(resolveBookingLocation()).rejects.toThrow('Chưa lấy được vị trí');
  await jest.advanceTimersByTimeAsync(20000);
  await failed;
  Location.getCurrentPositionAsync.mockResolvedValue({
    timestamp: Date.now(),
    coords: { latitude: 10, longitude: 106, accuracy: 10 },
  });
  await expect(resolveBookingLocation()).resolves.toEqual({ lat: 10, lng: 106 });
});
it('ignores cached GPS and requires a newly measured sample even if the cache advertises low error', async () => {
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.getLastKnownPositionAsync.mockResolvedValue({
    timestamp: Date.now() - 1000,
    coords: { latitude: 10.84, longitude: 106.68, accuracy: 9 },
  });
  Location.getCurrentPositionAsync.mockResolvedValue({
    timestamp: Date.now(),
    coords: { latitude: 10.85, longitude: 106.69, accuracy: 15 },
  });
  await expect(resolveBookingLocation({ details: true })).resolves.toMatchObject({
    lat: 10.85,
    lng: 106.69,
    accuracy: 15,
  });
  expect(Location.getLastKnownPositionAsync).not.toHaveBeenCalled();
  expect(Location.getCurrentPositionAsync).toHaveBeenCalledWith(
    expect.objectContaining({ accuracy: Location.Accuracy.High }),
  );
});
