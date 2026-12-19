import React from 'react';
import { AppState, Text } from 'react-native';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import NotificationsScreen from '../app/(worker)/(tabs)/notifications';
import { WorkerNotificationsProvider, useWorkerNotifications } from '../src/features/notifications/WorkerNotificationsContext';
import { apiClient } from '../src/services/api/apiClient';
import { socketService } from '../src/services/socket/socketService';
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), useFocusEffect: callback => require('react').useEffect(callback, [callback]) }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), patch: jest.fn() } }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: { connect: jest.fn(), on: jest.fn(), off: jest.fn() } }));
let rows, handlers;
const make = (id, category, title, target) => ({ id, category, title, body: 'Nội dung thông báo kiểm thử', target, targetId: 'order-1', createdAt: new Date().toISOString(), readAt: null });
beforeEach(() => {
  jest.clearAllMocks(); handlers = {};
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true, writable: true });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  rows = [make('job', 'JOB', 'Khách đã hủy công việc', 'ORDER'), make('profile', 'ACCOUNT', 'Hồ sơ thợ đã được duyệt', 'PROFILE'), make('wallet', 'EARNING', 'Ví đã được cộng tiền nạp', 'WALLET')];
  socketService.on.mockImplementation((event, handler) => { handlers[event] = handler; });
  apiClient.get.mockImplementation(async (_, { params } = {}) => ({ items: rows.filter(row => (!params?.category || params.category === 'ALL' || row.category === params.category) && (params?.unreadOnly !== 'true' || !row.readAt)).slice(0, params?.limit || 20), unreadCount: rows.filter(row => !row.readAt).length, pagination: { page: 1, totalPages: 1, total: rows.length } }));
  apiClient.patch.mockImplementation(async url => {
    if (url.endsWith('/read-all')) rows = rows.map(row => ({ ...row, readAt: new Date().toISOString() }));
    else { const id = url.split('/').at(-2); rows = rows.map(row => row.id === id ? { ...row, readAt: new Date().toISOString() } : row); }
    return {};
  });
});
it('displays domain notifications in one inbox and filters account events on the backend', async () => {
  const ui = render(<NotificationsScreen />);
  await ui.findByText('Hồ sơ thợ đã được duyệt');
  expect(ui.getByText('Khách đã hủy công việc')).toBeTruthy();
  fireEvent.press(ui.getByText('Tài khoản'));
  await waitFor(() => expect(apiClient.get).toHaveBeenLastCalledWith('/workers/me/notifications', expect.objectContaining({ params: expect.objectContaining({ category: 'ACCOUNT' }) })));
  await ui.findByText('Hồ sơ thợ đã được duyệt');
  expect(ui.queryByText('Khách đã hủy công việc')).toBeNull();
});
it('persists read state and routes to the domain destination instead of guessing from current order state', async () => {
  const ui = render(<NotificationsScreen />);
  fireEvent.press(await ui.findByLabelText('Khách đã hủy công việc, chưa đọc'));
  await waitFor(() => expect(apiClient.patch).toHaveBeenCalledWith('/workers/me/notifications/job/read'));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/(worker)/job/order-1'));
  await ui.findByLabelText('Khách đã hủy công việc, đã đọc');
  ui.unmount(); const reopened = render(<NotificationsScreen />);
  await reopened.findByLabelText('Khách đã hủy công việc, đã đọc');
});
it('marks all as read and supports a server unread-only filter', async () => {
  const ui = render(<NotificationsScreen />); await ui.findByText('3 thông báo chưa đọc');
  fireEvent.press(ui.getByText('Đọc tất cả'));
  await ui.findByText('0 thông báo chưa đọc');
  fireEvent.press(ui.getByLabelText('Chỉ hiện chưa đọc'));
  await ui.findByText('Không có thông báo chưa đọc trong mục này');
  expect(apiClient.patch).toHaveBeenCalledWith('/workers/me/notifications/read-all');
});
it('shows separate date headings and readable service, customer and address context', async () => {
  rows = [
    { ...make('older-job', 'JOB', 'Đã bắt đầu di chuyển', 'ORDER'), createdAt: '2026-12-11T02:00:00Z', body: 'Sửa điện\nKhách hàng: Trần Bình\nĐịa chỉ: 12 Nguyễn Huệ' },
    { ...make('job', 'JOB', 'Đã xác nhận đến nơi', 'ORDER'), createdAt: '2026-12-12T02:40:27Z', body: 'Lắp đặt vòi mới\nKhách hàng: Nguyễn Văn An\nĐịa chỉ: 306, Lê Đức Thọ' },
  ];
  const ui = render(<NotificationsScreen />);
  await ui.findByText(/Lắp đặt vòi mới\s+Khách hàng: Nguyễn Văn An\s+Địa chỉ: 306, Lê Đức Thọ/);
  expect(ui.getByText(/12\/12\/2026/)).toBeTruthy();
  expect(ui.getByText(/11\/12\/2026/)).toBeTruthy();
  expect(ui.queryByText('TRƯỚC ĐÓ')).toBeNull();
  expect(ui.getByText('09:40')).toBeTruthy();
  fireEvent.press(ui.getByLabelText('Đã xác nhận đến nơi, chưa đọc'));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/(worker)/job/order-1'));
});
function Probe() { const state = useWorkerNotifications(); return <><Text>{`Unread: ${state.unreadCount}`}</Text><Text>{state.banner?.title || 'No banner'}</Text></>; }
it('updates the global badge/banner through realtime and refreshes profile approval state', async () => {
  const refreshProfile = jest.fn();
  const ui = render(<WorkerNotificationsProvider userId="u1" refreshProfile={refreshProfile}><Probe /></WorkerNotificationsProvider>);
  await ui.findByText('Unread: 3');
  rows.unshift(make('approved', 'ACCOUNT', 'FaceID của bạn đã được duyệt', 'FACE'));
  await act(async () => handlers['worker-notifications:changed']({ profileChanged: true }));
  await ui.findByText('Unread: 4'); await ui.findByText('FaceID của bạn đã được duyệt');
  expect(refreshProfile).toHaveBeenCalledTimes(1);
  ui.unmount(); expect(socketService.off).toHaveBeenCalledWith('worker-notifications:changed', expect.any(Function));
});
