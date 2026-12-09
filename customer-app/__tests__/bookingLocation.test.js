import * as Location from 'expo-location';
import { resolveBookingLocation } from '../src/features/booking/services/bookingLocation';

jest.mock('expo-location', () => ({ requestForegroundPermissionsAsync: jest.fn(), getCurrentPositionAsync: jest.fn(), Accuracy: { High: 1 } }));
beforeEach(() => { jest.resetAllMocks(); jest.useFakeTimers(); });
afterEach(() => jest.useRealTimers());
it('does not read GPS when permission is denied', async () => {
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
  await expect(resolveBookingLocation()).rejects.toThrow('cho phép truy cập vị trí');
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
});
it('times out stalled GPS and allows a successful subsequent attempt', async () => {
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.getCurrentPositionAsync.mockImplementationOnce(() => new Promise(() => {}));
  const failed = expect(resolveBookingLocation()).rejects.toThrow('Chưa lấy được vị trí');
  await jest.advanceTimersByTimeAsync(15000);
  await failed;
  Location.getCurrentPositionAsync.mockResolvedValue({ coords: { latitude: 10, longitude: 106 } });
  await expect(resolveBookingLocation()).resolves.toEqual({ lat: 10, lng: 106 });
});
