import * as Location from 'expo-location';
import { freshBookingLocation } from '../src/features/booking/services/freshBookingLocation';
jest.mock('expo-location', () => ({
  watchPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Highest: 6, High: 4 },
}));
const remove = jest.fn();
const fix = (age = 0, accuracy = 10) => ({
  timestamp: Date.now() - age,
  coords: { latitude: 10.84, longitude: 106.68, accuracy },
});
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  Location.watchPositionAsync.mockResolvedValue({ remove });
  Location.getCurrentPositionAsync.mockImplementation(() => new Promise(() => {}));
});
afterEach(() => jest.useRealTimers());
it('rejects the old nine-metre-accuracy GPS sample and waits for a new observation', async () => {
  Location.getCurrentPositionAsync.mockResolvedValue(fix(714000, 9));
  const result = freshBookingLocation();
  let resolved = false;
  result.then(() => {
    resolved = true;
  });
  await jest.advanceTimersByTimeAsync(1000);
  expect(resolved).toBe(false);
  const current = fix();
  Location.watchPositionAsync.mock.calls[0][1](current);
  await expect(result).resolves.toBe(current);
  expect(remove).toHaveBeenCalledTimes(1);
});
it('times out instead of relabelling an old GPS fix as current', async () => {
  Location.getCurrentPositionAsync.mockResolvedValue(fix(300000, 5));
  const failed = expect(freshBookingLocation()).rejects.toThrow('vị trí mới');
  await jest.advanceTimersByTimeAsync(20000);
  await failed;
  expect(remove).toHaveBeenCalledTimes(1);
});
it('reports the best fresh estimate after the deadline if no precise fix arrives', async () => {
  const result = freshBookingLocation();
  await jest.advanceTimersByTimeAsync(1);
  const callback = Location.watchPositionAsync.mock.calls[0][1];
  callback(fix(0, 150));
  const best = fix(0, 40);
  callback(best);
  await jest.advanceTimersByTimeAsync(20000);
  await expect(result).resolves.toBe(best);
});
it('cancels native tracking when the user selects a map pin or closes the picker', async () => {
  const controller = new AbortController();
  const result = freshBookingLocation(controller.signal);
  const failed = expect(result).rejects.toMatchObject({ code: 'LOCATION_CANCELLED' });
  await jest.advanceTimersByTimeAsync(1);
  controller.abort();
  await failed;
  expect(remove).toHaveBeenCalledTimes(1);
});
it('removes a native watcher that finishes registering after cancellation', async () => {
  let finish;
  Location.watchPositionAsync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const controller = new AbortController();
  const failed = expect(freshBookingLocation(controller.signal)).rejects.toMatchObject({
    code: 'LOCATION_CANCELLED',
  });
  await jest.advanceTimersByTimeAsync(1);
  controller.abort();
  await failed;
  finish({ remove });
  await jest.advanceTimersByTimeAsync(1);
  expect(remove).toHaveBeenCalledTimes(1);
});
