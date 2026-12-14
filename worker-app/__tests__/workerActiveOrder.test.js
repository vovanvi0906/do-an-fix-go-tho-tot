import React from 'react';
import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import { apiClient } from '../src/services/api/apiClient';
import * as Location from 'expo-location';
import { render, waitFor, act, fireEvent } from '@testing-library/react-native';
import WorkerDashboardScreen from '../app/(worker)/(tabs)/index';
import { orderService } from '../src/services/api/orderService';
import { socketService } from '../src/services/socket/socketService';
// Idle card copy changed in 1143934 ("Không có công việc đang thực hiện." → online/offline idle text).
const IDLE = /^(Đang chờ công việc mới|Đang ngoại tuyến)$/;
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: cb => require('react').useEffect(cb, [cb]),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/features/availability/backgroundAvailability', () => ({ prepareBackgroundAvailability: jest.fn(async () => {}), startBackgroundAvailability: jest.fn(async () => true), stopBackgroundAvailability: jest.fn(async () => {}) }));
jest.mock('expo-location', () => ({ requestForegroundPermissionsAsync: jest.fn(), getLastKnownPositionAsync: jest.fn(async () => null), getCurrentPositionAsync: jest.fn(), Accuracy: { High: 1, Balanced: 2 } }));
jest.mock('expo-image-picker', () => ({}));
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
it('online waits for backend ACK and never flips after permission denial', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  // Isolate availability permission behavior; actual face gate is covered below.
  Location.requestForegroundPermissionsAsync.mockResolvedValueOnce({ status: 'denied' });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByText(IDLE)).toBeTruthy());
  fireEvent(ui.getByRole('switch'), 'valueChange', true);
  await waitFor(() => expect(alert).toHaveBeenCalled());
  expect(apiClient.patch).not.toHaveBeenCalled();
  expect(ui.queryByText('ĐANG BẬT NHẬN ĐƠN')).toBeNull();
  alert.mockRestore();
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
  expect(ui.queryByText('ĐANG BẬT NHẬN ĐƠN')).toBeNull();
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
  await waitFor(() => expect(ui.getByText('ĐANG BẬT NHẬN ĐƠN')).toBeTruthy());
  expect(apiClient.get).not.toHaveBeenCalledWith('/workers/me/face/status');
  expect(apiClient.patch).toHaveBeenCalledWith('/workers/status', { isOnline: true, lat: 10, lng: 106 });
});


it('keeps online UI while a reconnect refresh is still loading', async () => {
  orderService.getCurrentWorkerOrder.mockResolvedValue(null);
  apiClient.get.mockResolvedValue({ ...eligible, isOnline: true });
  const ui = render(<WorkerDashboardScreen />);
  await waitFor(() => expect(ui.getByText('ĐANG BẬT NHẬN ĐƠN')).toBeTruthy());
  apiClient.get.mockImplementation(() => new Promise(() => {}));
  const reconnects = socketService.on.mock.calls.filter(([event]) => event === 'connect').map(([, handler]) => handler);
  act(() => { reconnects.forEach(handler => { void handler(); }); });
  expect(ui.getByText('ĐANG BẬT NHẬN ĐƠN')).toBeTruthy();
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

async function showIncomingOffer(ui) {
  await waitFor(() => expect(ui.getByText('ĐANG BẬT NHẬN ĐƠN')).toBeTruthy());
  await waitFor(() => expect(ui.getByText(IDLE)).toBeTruthy());
  const handler = socketService.on.mock.calls.filter(([event]) => event === 'order.new').slice(-1)[0][1];
  act(() => handler({ orderId: 'accepted-order-1', service: { name: 'Dịch vụ mới' } }));
}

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
