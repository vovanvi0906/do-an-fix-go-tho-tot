import React from 'react';
import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import WorkerJobDetailScreen from '../app/(worker)/job/[id]';
import { apiClient } from '../src/services/api/apiClient';
import { orderService } from '../src/services/api/orderService';
import { socketService } from '../src/services/socket/socketService';

const mockPush = jest.fn();
const mockStartTracking = jest.fn(async () => true);
const mockStopTracking = jest.fn();
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'order-1', price: '999999', faceVerified: 'true' }),
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: callback => require('react').useEffect(callback, [callback]),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/features/auth', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));
jest.mock('../src/hooks/useWorkerLocationTracker', () => ({ useWorkerLocationTracker: () => ({
  isTracking: false, startTracking: mockStartTracking, stopTracking: mockStopTracking,
}) }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), patch: jest.fn() } }));
jest.mock('../src/services/api/orderService', () => ({ orderService: { getOrderById: jest.fn(), cancelOrder: jest.fn() } }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: {
  joinOrderRoom: jest.fn(), leaveOrderRoom: jest.fn(), on: jest.fn(), off: jest.fn(), emit: jest.fn(),
} }));
const statusText = status => ({ MATCHED: 'Đã nhận đơn', WORKER_EN_ROUTE: 'Thợ đang di chuyển', ARRIVED: 'Thợ đã đến nơi', IN_PROGRESS: 'Đang thực hiện', AWAITING_ACCEPTANCE: 'Chờ nghiệm thu', AWAITING_PAYMENT: 'Chờ thanh toán', COMPLETED: 'Hoàn thành' }[status] || status);
const snapshot = status => ({ id: 'order-1', status, estimatedPrice: 100000,
  service: { name: 'Dịch vụ từ server' }, customer: { name: 'Khách từ server' }, addressText: 'Địa chỉ server' });
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  apiClient.get.mockResolvedValue({ faceVerifiedAt: new Date().toISOString() });
  orderService.getOrderById.mockResolvedValue(snapshot('MATCHED'));
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(() => {
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('cancels the assigned job, stops location tracking and reloads the cancelled snapshot', async () => {
  orderService.getOrderById.mockResolvedValue({ ...snapshot('WORKER_EN_ROUTE'), cancellation: { allowed: true, fee: 20000 } });
  orderService.cancelOrder.mockImplementation(async () => {
    const cancelled = { ...snapshot('CANCELLED'), cancellationReason: 'Xe bị hỏng', cancellation: { allowed: false, fee: null } };
    orderService.getOrderById.mockResolvedValue(cancelled);
    return { success: true, order: cancelled };
  });
  const ui = render(<WorkerJobDetailScreen />);
  fireEvent.press(await ui.findByText('Hủy đơn hàng'));
  fireEvent.changeText(ui.getByLabelText('Lý do hủy đơn'), 'Xe bị hỏng');
  fireEvent.press(ui.getByLabelText('Xác nhận hủy đơn'));
  await waitFor(() => expect(orderService.cancelOrder).toHaveBeenCalledWith('order-1', 'Xe bị hỏng', 20000));
  await ui.findByText('Trạng thái: Đã hủy');
  expect(mockStopTracking).toHaveBeenCalled();
  expect(ui.queryByText('ĐÃ ĐẾN NƠI')).toBeNull();
  expect(ui.queryByText('Hủy đơn hàng')).toBeNull();
  expect(ui.getByText('Lý do hủy: Xe bị hỏng')).toBeTruthy();
});
it('keeps the reason and reopens confirmation with the refreshed fee after a conflict', async () => {
  orderService.getOrderById.mockResolvedValue({ ...snapshot('MATCHED'), cancellation: { allowed: true, fee: 20000 } });
  orderService.cancelOrder.mockImplementation(async () => {
    orderService.getOrderById.mockResolvedValue({ ...snapshot('MATCHED'), cancellation: { allowed: true, fee: 30000 } });
    throw new Error('Phí hủy đã thay đổi');
  });
  const ui = render(<WorkerJobDetailScreen />);
  fireEvent.press(await ui.findByText('Hủy đơn hàng'));
  fireEvent.changeText(ui.getByLabelText('Lý do hủy đơn'), 'Xe bị hỏng');
  fireEvent.press(ui.getByLabelText('Xác nhận hủy đơn'));
  await ui.findByText('Phí hủy dự kiến: 30.000 ₫');
  expect(ui.getByLabelText('Lý do hủy đơn').props.value).toBe('Xe bị hỏng');
  expect(ui.getAllByText('Phí hủy đã thay đổi').length).toBeGreaterThan(0);
});
