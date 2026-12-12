import * as Location from 'expo-location';
import { getAvailabilityPosition } from '../src/features/availability/getAvailabilityPosition';

jest.mock('expo-location', () => ({
  hasServicesEnabledAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(), getCurrentPositionAsync: jest.fn(), Accuracy: { Balanced: 3 },
}));
const position = { coords: { latitude: 10, longitude: 106 } };
beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers();
  Location.hasServicesEnabledAsync.mockResolvedValue(true);
  Location.getLastKnownPositionAsync.mockResolvedValue(null);
});
afterEach(() => jest.useRealTimers());
it('uses recent location without waiting for a new GPS fix', async () => {
  Location.getLastKnownPositionAsync.mockResolvedValue(position);
  await expect(getAvailabilityPosition()).resolves.toBe(position);
  expect(Location.getLastKnownPositionAsync).toHaveBeenCalledWith({ maxAge: 60000, requiredAccuracy: 200 });
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  expect(jest.getTimerCount()).toBe(0);
});
it('waits for a slow first fix instead of failing after ten seconds', async () => {
  Location.getCurrentPositionAsync.mockImplementation(() => new Promise(resolve => setTimeout(() => resolve(position), 15000)));
  const result = getAvailabilityPosition();
  await jest.advanceTimersByTimeAsync(15000);
  await expect(result).resolves.toBe(position);
  expect(Location.getCurrentPositionAsync).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
});
it('releases a stalled GPS request and allows another attempt', async () => {
  Location.getCurrentPositionAsync.mockImplementation(() => new Promise(() => {}));
  const failed = expect(getAvailabilityPosition()).rejects.toThrow('Chưa lấy được tọa độ sau 30 giây');
  await jest.advanceTimersByTimeAsync(30000);
  await failed;
  expect(jest.getTimerCount()).toBe(0);
  Location.getCurrentPositionAsync.mockResolvedValue(position);
  await expect(getAvailabilityPosition()).resolves.toBe(position);
});
it('distinguishes disabled location services from a slow position fix', async () => {
  Location.hasServicesEnabledAsync.mockResolvedValue(false);
  await expect(getAvailabilityPosition()).rejects.toThrow('Dịch vụ vị trí đang tắt');
  expect(Location.getLastKnownPositionAsync).not.toHaveBeenCalled();
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  expect(jest.getTimerCount()).toBe(0);
});
it('requests a fresh fix when reading cached location fails', async () => {
  Location.getLastKnownPositionAsync.mockRejectedValue(new Error('Cache unavailable'));
  Location.getCurrentPositionAsync.mockResolvedValue(position);
  await expect(getAvailabilityPosition()).resolves.toBe(position);
  expect(jest.getTimerCount()).toBe(0);
});
it('does not let a stalled cache lookup block the fresh location request', async () => {
  Location.getLastKnownPositionAsync.mockImplementation(() => new Promise(() => {}));
  Location.getCurrentPositionAsync.mockResolvedValue(position);
  const result = getAvailabilityPosition();
  await jest.advanceTimersByTimeAsync(1000);
  await expect(result).resolves.toBe(position);
  expect(jest.getTimerCount()).toBe(0);
});
it('does not start a location request if the service check returns after the deadline', async () => {
  let finish;
  Location.hasServicesEnabledAsync.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const failed = expect(getAvailabilityPosition()).rejects.toThrow('Chưa lấy được tọa độ');
  await jest.advanceTimersByTimeAsync(30000);
  await failed;
  finish(true);
  await jest.advanceTimersByTimeAsync(0);
  expect(Location.getLastKnownPositionAsync).not.toHaveBeenCalled();
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
});
