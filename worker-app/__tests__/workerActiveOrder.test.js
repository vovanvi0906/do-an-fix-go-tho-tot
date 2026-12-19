import React from 'react';
import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import { apiClient } from '../src/services/api/apiClient';
import * as Location from 'expo-location';
import { render, waitFor, act, fireEvent } from '@testing-library/react-native';
import WorkerDashboardScreen from '../app/(worker)/(tabs)/index';
import { orderService } from '../src/services/api/orderService';
import { socketService } from '../src/services/socket/socketService';
import { startBackgroundAvailability, stopBackgroundAvailability } from '../src/features/availability/backgroundAvailability';
const IDLE = /^(Đang tìm công việc phù hợp|Công việc tiếp theo đang chờ)$/;
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: cb => require('react').useEffect(cb, [cb]),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/features/availability/backgroundAvailability', () => ({ prepareBackgroundAvailability: jest.fn(async () => {}), startBackgroundAvailability: jest.fn(async () => true), stopBackgroundAvailability: jest.fn(async () => {}) }));
jest.mock('expo-location', () => ({ requestForegroundPermissionsAsync: jest.fn(), hasServicesEnabledAsync: jest.fn(async () => true), getLastKnownPositionAsync: jest.fn(async () => null), getCurrentPositionAsync: jest.fn(), Accuracy: { High: 1, Balanced: 2 } }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('../src/features/face-verification/hooks/useWorkerFaceStatus', () => ({
  useWorkerFaceStatus: () => ({ status: null, loading: false, error: '', reload: mockReloadFaceStatus }),
}));
const mockReloadFaceStatus = jest.fn();
jest.mock('../src/features/auth', () => ({ useAuth: () => ({ user: { id: 'worker-1' } }) }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), patch: jest.fn() } }));
jest.mock('../src/services/api/orderService', () => ({ orderService: { getCurrentWorkerOrder: jest.fn(), acceptOrder: jest.fn() } }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: {
  connect: jest.fn(), on: jest.fn(), off: jest.fn(), joinOrderRoom: jest.fn(), leaveOrderRoom: jest.fn(),
} }));
const eligible = { user: { role: 'WORKER', status: 'ACTIVE' }, approvalStatus: 'APPROVED', workerServices: [{ id: 'svc' }], faceVerifiedAt: new Date().toISOString(), isOnline: false };
beforeEach(() => {
  jest.clearAllMocks();
  apiClient.get.mockResolvedValue(eligible);
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.getCurrentPositionAsync.mockResolvedValue({ coords: { latitude: 10, longitude: 106 } });
});
it('restores backend active card on launch, navigates by ID only, clears completed work after reconnect', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValueOnce({ id: 'order-1', status: 'AWAITING_PAYMENT', service: { name: 'Dịch vụ backend' }, estimatedPrice: 123000, addressText: 'Địa chỉ backend' }).mockResolvedValue(null);
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByText('Chờ thanh toán')).toBeTruthy());
  expect(ui.getByText('Dịch vụ backend')).toBeTruthy();
  expect(ui.getByText('📍 Địa chỉ backend')).toBeTruthy();
  expect(socketService.joinOrderRoom).toHaveBeenCalledWith('order-1');
  fireEvent.press(ui.getByText('Xem chi tiết công việc'));
  expect(mockPush).toHaveBeenCalledWith('/(worker)/job/order-1');
  const reconnects = socketService.on.mock.calls.filter(([event]) => event === 'connect').map(([, handler]) => handler);
  await act(async () => Promise.all(reconnects.map(handler => handler())));
  expect(ui.queryByText('Dịch vụ backend')).toBeNull();
  expect(ui.getByText(IDLE)).toBeTruthy();
});
it('shows loading then recoverable error without an active card', async () => {
  let reject;
  orderService.getCurrentWorkerOrder.mockImplementationOnce(() => new Promise((resolve, fail) => { reject = fail; })).mockResolvedValue(null);
  const ui = render(<WorkerDashboardScreen />);
  expect(ui.getByLabelText('Đang khôi phục công việc')).toBeTruthy();
  await act(async () => reject(new Error('Không có mạng')));
  expect(ui.queryByText('Xem chi tiết công việc')).toBeNull();
  fireEvent.press(ui.getByText('Không có mạng — Thử lại'));
  await waitFor(() => expect(ui.getByText(IDLE)).toBeTruthy());
});

afterEach(() => jest.restoreAllMocks());
it('restores the switch after permission denial without sending a status request', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  // Isolate availability permission behavior; actual face gate is covered below.
  Location.requestForegroundPermissionsAsync.mockResolvedValueOnce({ status: 'denied' });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByText(IDLE)).toBeTruthy());
  fireEvent(ui.getByRole('switch'), 'valueChange', true);
  await waitFor(() => expect(alert).toHaveBeenCalled());
  expect(apiClient.patch).not.toHaveBeenCalled();
  expect(ui.queryByText('Đang nhận đơn')).toBeNull();
  alert.mockRestore();
});

it.each([true, false])('immediately switches to %s without a spinner, then restores on network failure', async online => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  apiClient.get.mockResolvedValue({ ...eligible, isOnline: !online });
  let rejectStatus;
  apiClient.patch.mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectStatus = reject; }));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByRole('switch').props.value).toBe(!online));
  await waitFor(() => expect(ui.getByRole('switch').props.disabled).toBe(false));
  const reads = apiClient.get.mock.calls.filter(([url]) => url === '/workers/me').length;
  fireEvent(ui.getByRole('switch'), 'valueChange', online);
  expect(ui.getByRole('switch').props.value).toBe(online);
  expect(ui.queryByLabelText('Đang cập nhật trạng thái nhận đơn')).toBeNull();
  expect(ui.getByText(online ? 'Đang bật nhận đơn…' : 'Đang tắt nhận đơn…')).toBeTruthy();
  await waitFor(() => expect(rejectStatus).toBeDefined());
  expect(apiClient.get.mock.calls.filter(([url]) => url === '/workers/me')).toHaveLength(reads);
  expect(startBackgroundAvailability).not.toHaveBeenCalled();
  expect(stopBackgroundAvailability).not.toHaveBeenCalled();
  const handler = socketService.on.mock.calls.filter(([event]) => event === 'order.new').slice(-1)[0][1];
  act(() => handler({ orderId: 'pending-offer', service: { name: 'Đơn khi chưa xác nhận' } }));
  expect(ui.queryByText('Đơn khi chưa xác nhận')).toBeNull();
  await act(async () => rejectStatus(new Error('Mất kết nối')));
  expect(ui.getByRole('switch').props.value).toBe(!online);
  expect(ui.getByRole('switch').props.disabled).toBe(false);
  expect(alert).toHaveBeenCalledWith('Chưa cập nhật trạng thái', 'Mất kết nối');
});

it('restores offline when starting background availability fails after an online ACK', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  apiClient.patch.mockImplementation(async (_url, body) => ({ isOnline: body.isOnline }));
  startBackgroundAvailability.mockRejectedValueOnce(new Error('Không khởi động được vị trí nền'));
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByRole('switch').props.disabled).toBe(false));
  fireEvent(ui.getByRole('switch'), 'valueChange', true);
  expect(ui.getByRole('switch').props.value).toBe(true);
  await waitFor(() => expect(ui.getByRole('switch').props.disabled).toBe(false));
  expect(ui.getByRole('switch').props.value).toBe(false);
  expect(apiClient.patch).toHaveBeenLastCalledWith('/workers/status', { isOnline: false });
});
it('requires a matching availability ACK', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  apiClient.patch.mockResolvedValue({ isOnline: false });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByText(IDLE)).toBeTruthy());
  fireEvent(ui.getByRole('switch'), 'valueChange', true);
  await waitFor(() => expect(apiClient.patch).toHaveBeenCalledWith('/workers/status', { isOnline: true, lat: 10, lng: 106 }));
  await waitFor(() => expect(alert).toHaveBeenCalled());
  expect(ui.queryByText('Đang nhận đơn')).toBeNull();
  alert.mockRestore();
});

it('AC-03 goes online without Daily proof and without starting any face session', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  apiClient.patch.mockImplementation(async () => {
    apiClient.get.mockResolvedValue({ ...eligible, isOnline: true });
    return { isOnline: true };
  });
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByText(IDLE)).toBeTruthy());
  fireEvent(ui.getByRole('switch'), 'valueChange', true);
  await waitFor(() => expect(ui.getByText('Đang nhận đơn')).toBeTruthy());
  expect(apiClient.get).not.toHaveBeenCalledWith('/workers/me/face/status');
  expect(apiClient.patch).toHaveBeenCalledWith('/workers/status', { isOnline: true, lat: 10, lng: 106 });
});


it('keeps online UI while a reconnect refresh is still loading', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  apiClient.get.mockResolvedValue({ ...eligible, isOnline: true });
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByText('Đang nhận đơn')).toBeTruthy());
  apiClient.get.mockImplementation(() => new Promise(() => {}));
  const reconnects = socketService.on.mock.calls.filter(([event]) => event === 'connect').map(([, handler]) => handler);
  act(() => { reconnects.forEach(handler => { void handler(); }); });
  expect(ui.getByText('Đang nhận đơn')).toBeTruthy();
});

it('can toggle online, offline, then online again without duplicate status requests', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  apiClient.patch.mockImplementation(async (url, body) => {
    apiClient.get.mockResolvedValue({ ...eligible, isOnline: body.isOnline });
    return { isOnline: body.isOnline };
  });
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByRole('switch').props.disabled).toBe(false));
  for (const online of [true, false, true]) {
    fireEvent(ui.getByRole('switch'), 'valueChange', online);
    fireEvent(ui.getByRole('switch'), 'valueChange', online);
    await waitFor(() => {
      expect(ui.getByRole('switch').props.value).toBe(online);
      expect(ui.getByRole('switch').props.disabled).toBe(false);
    });
  }
  expect(apiClient.patch).toHaveBeenCalledTimes(3);
});

it.each(['MATCHED', 'WORKER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'AWAITING_PAYMENT'])(
  'can turn availability off and back on with an active %s job without receiving another offer',
  async status => {
    apiClient.get.mockResolvedValue({ ...eligible, isOnline: true });
    orderService.getCurrentWorkerOrder.mockResolvedValue({
      id: 'current-job', status, service: { name: 'Công việc hiện tại' },
    });
    apiClient.patch.mockImplementation(async (_url, body) => {
      apiClient.get.mockResolvedValue({ ...eligible, isOnline: body.isOnline });
      return { isOnline: body.isOnline };
    });
    const ui = render(<WorkerDashboardScreen />);
    await waitFor(() => {
      expect(ui.getByText('Công việc hiện tại')).toBeTruthy();
      expect(ui.getByRole('switch').props.value).toBe(true);
    });
    for (const online of [false, true]) {
      fireEvent(ui.getByRole('switch'), 'valueChange', online);
      await waitFor(() => {
        expect(ui.getByRole('switch').props.value).toBe(online);
        expect(ui.getByRole('switch').props.disabled).toBe(false);
      });
    }
    expect(apiClient.patch.mock.calls).toEqual([
      ['/workers/status', { isOnline: false }],
      ['/workers/status', { isOnline: true, lat: 10, lng: 106 }],
    ]);
    const handler = socketService.on.mock.calls.filter(([event]) => event === 'order.new').slice(-1)[0][1];
    act(() => handler({ orderId: 'another-job', service: { name: 'Đơn khác' } }));
    expect(ui.queryByText('Đơn khác')).toBeNull();
    expect(apiClient.get).not.toHaveBeenCalledWith('/orders/worker/offers');
    expect(ui.getByText('Công việc hiện tại')).toBeTruthy();
    expect(orderService.acceptOrder).not.toHaveBeenCalled();
  },
);

async function showIncomingOffer(ui) {
  await waitFor(() => expect(ui.getByText('Đang nhận đơn')).toBeTruthy());
  await waitFor(() => expect(ui.getByText(IDLE)).toBeTruthy());
  const handler = socketService.on.mock.calls.filter(([event]) => event === 'order.new').slice(-1)[0][1];
  act(() => handler({ orderId: 'accepted-order-1', createdAt: new Date().toISOString(), service: { name: 'Dịch vụ mới' } }));
}

it('does not show a new-order popup for a stale socket event', async () => {
  apiClient.get.mockResolvedValue({ ...eligible, isOnline: true });
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByText('Đang nhận đơn')).toBeTruthy());
  await waitFor(() => expect(ui.getByText(IDLE)).toBeTruthy());
  const handler = socketService.on.mock.calls.filter(([event]) => event === 'order.new').slice(-1)[0][1];
  act(() => handler({ orderId: 'stale', createdAt: new Date(Date.now() - 86400000).toISOString(), service: { name: 'Đơn cũ từ hôm trước' } }));
  expect(ui.queryByText('Đơn cũ từ hôm trước')).toBeNull();
  expect(ui.queryByText(/NHẬN ĐƠN NGAY/)).toBeNull();
});

it('opens the accepted job immediately without waiting for active-order refresh', async () => {
  apiClient.get.mockResolvedValue({ ...eligible, isOnline: true });
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  let resolveAccept;
  orderService.acceptOrder.mockImplementation(() => new Promise(resolve => { resolveAccept = resolve; }));
  const ui = render(<WorkerDashboardScreen />);
  await showIncomingOffer(ui);
  fireEvent.press(ui.getByText(/NHẬN ĐƠN NGAY/));
  expect(orderService.acceptOrder).toHaveBeenCalledWith('accepted-order-1');
  expect(mockPush).not.toHaveBeenCalled();
  orderService.getCurrentWorkerOrder.mockImplementation(() => new Promise(() => {}));
  await act(async () => resolveAccept({ success: true }));
  expect(mockPush).toHaveBeenCalledWith('/(worker)/job/accepted-order-1');
});

it('stays on the dashboard when acceptance fails', async () => {
  apiClient.get.mockResolvedValue({ ...eligible, isOnline: true });
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  orderService.acceptOrder.mockRejectedValue(new Error('Đơn đã có thợ khác nhận'));
  const ui = render(<WorkerDashboardScreen />);
  await showIncomingOffer(ui);
  fireEvent.press(ui.getByText(/NHẬN ĐƠN NGAY/));
  await waitFor(() => expect(ui.getByText('Đơn đã có người nhận')).toBeTruthy());
  expect(mockPush).not.toHaveBeenCalled();
});
