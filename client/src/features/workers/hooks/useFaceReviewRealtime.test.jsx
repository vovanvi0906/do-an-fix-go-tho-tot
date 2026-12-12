import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { io } from 'socket.io-client';
import { useFaceReviewRealtime } from './useFaceReviewRealtime';
vi.mock('socket.io-client', () => ({ io: vi.fn() }));
vi.mock('../../../services/storage/tokenStorage', () => ({ tokenStorage: { getAccessToken: () => 'test-access-token' } }));
let socket, handlers;
beforeEach(() => {
  vi.useFakeTimers(); handlers = {};
  socket = { on: vi.fn((event, fn) => { handlers[event] = fn; }), off: vi.fn(), connect: vi.fn(), disconnect: vi.fn() };
  io.mockReturnValue(socket);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });
it('authenticates its namespace, handles changes/reconnect, reconciles missed events and cleans up', () => {
  const change = vi.fn(), resync = vi.fn();
  const h = renderHook(() => useFaceReviewRealtime(change, resync));
  const [url, options] = io.mock.calls[0];
  expect(url).toMatch(/\/face-reviews$/);
  const auth = vi.fn(); options.auth(auth); expect(auth).toHaveBeenCalledWith({ token: 'test-access-token' });
  act(() => handlers.connect()); expect(h.result.current).toBe(true); expect(resync).toHaveBeenCalledTimes(1);
  act(() => handlers['face-review:changed']({ workerId: 'w', action: 'SUBMITTED' }));
  expect(change).toHaveBeenCalledWith({ workerId: 'w', action: 'SUBMITTED' });
  act(() => handlers.disconnect()); expect(h.result.current).toBe(false);
  act(() => handlers.connect()); expect(resync).toHaveBeenCalledTimes(2);
  act(() => vi.advanceTimersByTime(60000)); expect(resync).toHaveBeenCalledTimes(3);
  h.unmount(); expect(socket.disconnect).toHaveBeenCalledTimes(1);
  expect(socket.off).toHaveBeenCalledWith('face-review:changed', expect.any(Function));
});
