import * as Location from 'expo-location';
import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { useBooking } from '../src/features/booking/hooks/useBooking';
import { bookingService } from '../src/features/booking/services/bookingService';
import { orderService } from '../src/services/api/orderService';
import { orderStorage } from '../src/services/storage/orderStorage';
import { socketService } from '../src/services/socket/socketService';

jest.mock('expo-location', () => ({ requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'denied' })), getCurrentPositionAsync: jest.fn(), Accuracy: { High: 1 } }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn() } }));
jest.mock('../src/features/booking/services/bookingService', () => ({ bookingService: {
  getAvailableServices: jest.fn(async () => []), createBooking: jest.fn(), cancelBooking: jest.fn(async () => {}),
} }));
jest.mock('../src/services/api/orderService', () => ({ orderService: { getOrderById: jest.fn() } }));
jest.mock('../src/services/storage/orderStorage', () => ({ orderStorage: {
  getLocalOrders: jest.fn(async () => []), saveOrder: jest.fn(async () => {}),
} }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: {
  connect: jest.fn(), on: jest.fn(), off: jest.fn(), joinOrderRoom: jest.fn(), leaveOrderRoom: jest.fn(),
} }));

const startTime = new Date('2026-11-30T13:00:00Z').getTime();
let changeAppState;
const service = { id: 'service', name: 'Sửa điện' };
const emit = async (event, data) => {
  const callback = socketService.on.mock.calls.find(([name]) => name === event)?.[1];
  await act(async () => { await callback?.(data); });
};
const resumeAt = async seconds => {
  jest.setSystemTime(startTime + seconds * 1000);
  AppState.currentState = 'active';
  await act(async () => { changeAppState('active'); });
};
const start = async () => {
  const hook = renderHook(() => useBooking(service));
  await act(async () => {});
  await act(async () => { await hook.result.current.submitOrder({ lat: 10.8, lng: 106.7 }); });
  return hook;
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(startTime);
  jest.clearAllMocks();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, handler) => {
    changeAppState = handler;
    return { remove: jest.fn() };
  });
  bookingService.createBooking.mockResolvedValue({ orderId: 'order-1', status: 'SEARCHING_WORKER' });
  orderService.getOrderById.mockResolvedValue({ id: 'order-1', status: 'SEARCHING_WORKER', worker: null });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('counts real time after JS timers were suspended in another app without cancelling the search', async () => {
  const { result } = await start();
  await act(async () => { jest.advanceTimersByTime(21000); });
  expect(result.current.remainingSeconds).toBe(86379);
  AppState.currentState = 'background';
  await act(async () => { changeAppState('background'); });
  // Advance the clock, but deliver no JS interval callbacks, as Android does.
  await resumeAt(81);
  expect(result.current.remainingSeconds).toBe(86319);
  expect(result.current.matchingStatus).toBe('SEARCHING');
  expect(bookingService.cancelBooking).not.toHaveBeenCalled();
  expect(bookingService.createBooking).toHaveBeenCalledTimes(1);
  expect(socketService.joinOrderRoom).toHaveBeenLastCalledWith('order-1');
});

it('recovers a worker who accepted while the app was suspended, even after the countdown expired', async () => {
  const { result } = await start();
  AppState.currentState = 'background';
  const worker = { id: 'worker', fullName: 'Thợ điện' };
  orderService.getOrderById.mockResolvedValue({ id: 'order-1', status: 'MATCHED', worker });
  await resumeAt(86500);
  expect(result.current.remainingSeconds).toBe(0);
  expect(result.current.matchingStatus).toBe('FOUND');
  expect(result.current.assignedWorker).toEqual(worker);
  expect(bookingService.cancelBooking).not.toHaveBeenCalled();
});

it('finishes the wait immediately on return when the real deadline passed and server confirms no match', async () => {
  const { result } = await start();
  AppState.currentState = 'background';
  await resumeAt(86500);
  expect(result.current.remainingSeconds).toBe(0);
  expect(result.current.matchingStatus).toBe('TIMEOUT');
  expect(bookingService.cancelBooking).not.toHaveBeenCalled();
});

it('keeps an instant request open after two minutes and expires at 24 hours', async () => {
  const { result } = await start();
  await resumeAt(180);
  expect(result.current.matchingStatus).toBe('SEARCHING');
  expect(result.current.remainingSeconds).toBe(86220);
  await resumeAt(86400);
  expect(result.current.matchingStatus).toBe('TIMEOUT');
});

it('searches scheduled requests immediately and stops at the appointment', async () => {
  const hook = renderHook(() => useBooking(service));
  await act(async () => {});
  await act(async () => hook.result.current.submitOrder({ lat: 10.8, lng: 106.7, scheduleType: 'SCHEDULED', scheduledAt: new Date(startTime + 3600000).toISOString() }));
  expect(hook.result.current.remainingSeconds).toBe(3600);
  expect(hook.result.current.matchingStatus).toBe('SEARCHING');
  await resumeAt(3600);
  expect(hook.result.current.matchingStatus).toBe('TIMEOUT');
});

it('shows timeout when the server persists a no-worker expiry while the app was closed', async () => {
  const { result } = await start();
  orderService.getOrderById.mockResolvedValue({ status: 'CANCELLED', cancellationReason: 'Hết thời hạn tìm thợ nhưng chưa có thợ nhận đơn.' });
  await emit('connect');
  expect(result.current.matchingStatus).toBe('TIMEOUT');
});

it('keeps matching through temporary network loss and recovers the server result on reconnect', async () => {
  const { result } = await start();
  orderService.getOrderById.mockRejectedValueOnce(new Error('Network Error'));
  await resumeAt(86500);
  expect(result.current.matchingStatus).toBe('SEARCHING');
  expect(result.current.remainingSeconds).toBe(0);
  const worker = { id: 'worker' };
  orderService.getOrderById.mockResolvedValue({ id: 'order-1', status: 'MATCHED', worker });
  await emit('connect');
  expect(result.current.matchingStatus).toBe('FOUND');
  expect(result.current.assignedWorker).toEqual(worker);
});

it('polls to recover a missed acceptance socket event without resetting the timer', async () => {
  const { result } = await start();
  orderService.getOrderById.mockResolvedValue({ status: 'MATCHED', worker: { id: 'worker' } });
  await act(async () => { jest.advanceTimersByTime(5000); });
  expect(result.current.matchingStatus).toBe('FOUND');
  expect(bookingService.createBooking).toHaveBeenCalledTimes(1);
});

it('refreshes on return even when a pre-background request is still suspended', async () => {
  const { result } = await start();
  let resolveStaleSnapshot;
  orderService.getOrderById.mockReturnValueOnce(new Promise(resolve => { resolveStaleSnapshot = resolve; }));
  await emit('connect');
  AppState.currentState = 'background';
  await act(async () => { changeAppState('background'); });
  orderService.getOrderById.mockResolvedValue({ status: 'MATCHED', worker: { id: 'worker' } });
  await resumeAt(86500);
  expect(result.current.matchingStatus).toBe('FOUND');
  await act(async () => { resolveStaleSnapshot({ status: 'SEARCHING_WORKER' }); });
  expect(result.current.matchingStatus).toBe('FOUND');
});

it('does not let a late response or timeout undo cancellation or a confirmed match', async () => {
  const { result } = await start();
  let resolveSnapshot;
  orderService.getOrderById.mockReturnValueOnce(new Promise(resolve => { resolveSnapshot = resolve; }));
  await act(async () => { changeAppState('active'); });
  await act(async () => { await result.current.cancelMatching(); });
  await act(async () => { resolveSnapshot({ status: 'MATCHED', worker: { id: 'late' } }); });
  expect(result.current.matchingStatus).toBe('CANCELLED');
  expect(result.current.assignedWorker).toBeNull();
  await act(async () => { jest.advanceTimersByTime(300); });
  await act(async () => { await result.current.submitOrder({ lat: 10.8, lng: 106.7 }); });
  await emit('order:matched', { orderId: 'order-1', worker: { id: 'worker' } });
  await emit('order.timeout', { orderId: 'order-1' });
  await emit('order.accepted', { orderId: 'order-1', worker: { id: 'worker' } });
  expect(result.current.matchingStatus).toBe('FOUND');
  expect(orderStorage.saveOrder).toHaveBeenCalledTimes(1);
});

it('cleans up timers and lifecycle listeners without cancelling server-side matching', async () => {
  const { unmount } = await start();
  const listener = AppState.addEventListener.mock.results[0].value;
  unmount();
  expect(listener.remove).toHaveBeenCalled();
  expect(jest.getTimerCount()).toBe(0);
  expect(bookingService.cancelBooking).not.toHaveBeenCalled();
});

it('waits for initial GPS on the first submit and blocks duplicate submissions', async () => {
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  let resolvePosition;
  Location.getCurrentPositionAsync.mockImplementation(() => new Promise(resolve => { resolvePosition = resolve; }));
  const { result } = renderHook(() => useBooking(service));
  await act(async () => {});
  let submission;
  act(() => { submission = result.current.submitOrder(); });
  expect(result.current.isSubmitting).toBe(true);
  expect(bookingService.createBooking).not.toHaveBeenCalled();
  await act(async () => { expect(await result.current.submitOrder()).toBeNull(); });
  await act(async () => {
    resolvePosition({ timestamp: Date.now(), coords: { latitude: 10.8397724, longitude: 106.6792366, accuracy: 10 } });
    await submission;
  });
  expect(Location.getCurrentPositionAsync).toHaveBeenCalledTimes(1);
  expect(bookingService.createBooking).toHaveBeenCalledTimes(1);
  expect(bookingService.createBooking).toHaveBeenCalledWith(expect.objectContaining({ lat: 10.8397724, lng: 106.6792366 }));
  expect(result.current.errorMessage).toBe('');
});
