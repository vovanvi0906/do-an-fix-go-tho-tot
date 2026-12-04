import * as Location from 'expo-location';
import { getAvailabilityPosition } from '../src/features/availability/getAvailabilityPosition';

jest.mock('expo-location', () => ({
  getLastKnownPositionAsync: jest.fn(), getCurrentPositionAsync: jest.fn(), Accuracy: { Balanced: 3 },
}));
beforeEach(() => { jest.resetAllMocks(); jest.useFakeTimers(); });
afterEach(() => jest.useRealTimers());
it('uses recent location without waiting for a new GPS fix', async () => {
  const position = { coords: { latitude: 10, longitude: 106 } };
  Location.getLastKnownPositionAsync.mockResolvedValue(position);
  await expect(getAvailabilityPosition()).resolves.toBe(position);
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
});
it('releases a stalled GPS request and allows another attempt', async () => {
  Location.getLastKnownPositionAsync.mockResolvedValue(null);
  Location.getCurrentPositionAsync.mockImplementation(() => new Promise(() => {}));
  const failed = expect(getAvailabilityPosition()).rejects.toThrow('Chưa lấy được vị trí');
  await jest.advanceTimersByTimeAsync(10000);
  await failed;
  const position = { coords: { latitude: 10, longitude: 106 } };
  Location.getCurrentPositionAsync.mockResolvedValue(position);
  await expect(getAvailabilityPosition()).resolves.toBe(position);
});
