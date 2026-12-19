import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { useWorkerOfferRecovery } from '../src/features/orders/hooks/useWorkerOfferRecovery';
import { apiClient } from '../src/services/api/apiClient';
import { socketService } from '../src/services/socket/socketService';
jest.mock('expo-router', () => ({ useFocusEffect: cb => require('react').useEffect(cb, [cb]) }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn() } }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: { on: jest.fn(), off: jest.fn() } }));
beforeEach(() => {
  jest.clearAllMocks(); jest.useFakeTimers(); AppState.currentState = 'active';
  apiClient.get.mockResolvedValue({ data: [{ orderId: 'missed-order', createdAt: new Date().toISOString(), countdownSeconds: 30 }] });
});
afterEach(() => jest.useRealTimers());
it('recovers missed orders after loading finishes and avoids duplicate popups on reconnect', async () => {
  const seen = { current: new Set() }, show = jest.fn();
  const ui = renderHook(({ ready }) => useWorkerOfferRecovery(ready, seen, show), { initialProps: { ready: false } });
  expect(apiClient.get).not.toHaveBeenCalled();
  await act(async () => ui.rerender({ ready: true }));
  expect(show).toHaveBeenCalledWith(expect.objectContaining({ orderId: 'missed-order' }));
  const reconnect = socketService.on.mock.calls.find(([event]) => event === 'connect')[1];
  await act(async () => reconnect());
  expect(show).toHaveBeenCalledTimes(1);
});
it('ignores recovery that finishes after the worker goes offline', async () => {
  let resolve;
  apiClient.get.mockImplementation(() => new Promise(done => { resolve = done; }));
  const seen = { current: new Set() }, show = jest.fn();
  const ui = renderHook(({ ready }) => useWorkerOfferRecovery(ready, seen, show), { initialProps: { ready: true } });
  ui.rerender({ ready: false });
  await act(async () => resolve({ data: [{ orderId: 'late-order' }] }));
  expect(show).not.toHaveBeenCalled();
});

it('skips stale searching orders from older backends and continues to a fresh offer', async () => {
  apiClient.get.mockResolvedValue({ data: [
    { orderId: 'old', createdAt: new Date(Date.now() - 86400000).toISOString() },
    { orderId: 'fresh', createdAt: new Date().toISOString() },
  ] });
  const seen = { current: new Set() }, show = jest.fn();
  renderHook(() => useWorkerOfferRecovery(true, seen, show));
  await act(async () => {});
  expect(show).toHaveBeenCalledWith(expect.objectContaining({ orderId: 'fresh' }));
  expect(seen.current.has('old')).toBe(false);
});
