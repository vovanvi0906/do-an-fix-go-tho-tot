import React from 'react';
import { render, waitFor, fireEvent, act } from '@testing-library/react-native';

import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import MyServices from '../app/(worker)/services/index';
import Register from '../app/(worker)/services/register';
import { apiClient } from '../src/services/api/apiClient';
import { buildServiceTree, filterServices } from '../src/features/my-services/utils/buildServiceTree';
import { countActiveServices } from '../src/features/my-services/utils/countActiveServices';

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
  useFocusEffect: (cb) => require('react').useEffect(cb, [cb]),
  Stack: { Screen: () => null },
}));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), post: jest.fn(), patch: jest.fn() } }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: { on: jest.fn(), off: jest.fn() } }));

const cat = { id: 'c1', name: 'Điện lạnh' };
const cat2 = { id: 'c2', name: 'Sửa điện' };
const ac = { id: 't1', name: 'Máy lạnh' };
const catalog = [
  { id: 's1', name: 'Vệ sinh máy lạnh', category: cat, target: ac, selectable: false, registration: { status: 'ACTIVE' } },
  { id: 's2', name: 'Sửa chữa máy lạnh', category: cat, target: ac, selectable: true, registration: null },
  { id: 's3', name: 'Thay ổ cắm điện', category: cat2, target: { id: 't2', name: 'Ổ cắm điện' }, selectable: true, registration: null },
];
const view = (over) => ({ id: 'ws1', serviceId: 's1', serviceName: 'Vệ sinh máy lạnh', category: cat, target: ac, status: 'ACTIVE',
  actions: { deactivate: true, reactivate: false, resubmit: false }, ...over });
const mine = { canRequest: true, summary: { ACTIVE: 1, PENDING: 1, REJECTED: 1, INACTIVE: 0, DISABLED: 0 }, data: [
  view(), view({ id: 'ws2', serviceName: 'Sửa máy giặt', status: 'PENDING', actions: { deactivate: false, reactivate: false, resubmit: false } }),
  view({ id: 'ws3', serviceName: 'Bảo trì', status: 'REJECTED', rejectionReason: 'Thiếu kinh nghiệm', actions: { deactivate: false, reactivate: false, resubmit: true } }),
] };
beforeEach(() => { jest.clearAllMocks(); jest.spyOn(Alert, 'alert').mockImplementation(() => {}); });

describe('service tree & search (SVC-04/05, TC-27)', () => {
  it('groups Category → Object → Service and searches with or without diacritics', () => {
    const tree = buildServiceTree(catalog);
    expect(tree.map((c) => c.category.name)).toEqual(['Điện lạnh', 'Sửa điện']);
    expect(tree[0].targets[0].services.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(filterServices(catalog, 'may lanh').map((s) => s.id)).toEqual(['s1', 's2']);
    expect(filterServices(catalog, 'Ổ CẮM').map((s) => s.id)).toEqual(['s3']);
    expect(filterServices(catalog, '', 'c2').map((s) => s.id)).toEqual(['s3']);
  });
  it('profile metric counts only approved, available, offered services (TC-30)', () => {
    const ok = { approvalStatus: 'APPROVED', isAvailable: true, service: { isActive: true, category: { isActive: true } } };
    expect(countActiveServices([ok, { ...ok, approvalStatus: 'PENDING' }, { ...ok, approvalStatus: 'REJECTED' }, { ...ok, isAvailable: false },
      { ...ok, service: { isActive: false, category: { isActive: true } } }])).toBe(1);
  });
});

it('My Services shows real statuses, reasons, filters and only allowed actions (TC-03/12)', async () => {
  apiClient.get.mockResolvedValue(mine);
  const ui = render(<MyServices />);
  await waitFor(() => expect(ui.getByText('Thiếu kinh nghiệm', { exact: false })).toBeTruthy());
  const byId = (id) => ui.UNSAFE_getByProps({ nativeID: id });
  expect(byId('my-service-action-ws1')).toBeTruthy();
  expect(ui.UNSAFE_queryAllByProps({ nativeID: 'my-service-action-ws2' })).toHaveLength(0);
  expect(ui.queryByText('Kích hoạt lại')).toBeNull();
  expect(ui.getByText('Đăng ký lại')).toBeTruthy();
  fireEvent.press(byId('my-services-filter-PENDING'));
  await waitFor(() => expect(ui.queryByText('Bảo trì')).toBeNull());
  expect(ui.getByText('Sửa máy giặt')).toBeTruthy();
});

it('deactivation asks for confirmation with the required wording (TC-14)', async () => {
  apiClient.get.mockResolvedValue(mine);
  apiClient.patch.mockResolvedValue({ changed: true, warning: null });
  const ui = render(<MyServices />);
  await waitFor(() => expect(ui.getByText('Vệ sinh máy lạnh')).toBeTruthy());
  fireEvent.press(ui.UNSAFE_getByProps({ nativeID: 'my-service-action-ws1' }));
  expect(Alert.alert).toHaveBeenCalledWith('Ngừng nhận dịch vụ?', expect.stringContaining('Các công việc đã nhận vẫn cần được hoàn thành'), expect.any(Array));
  const confirm = Alert.alert.mock.calls[0][2].find((b) => b.text === 'Ngừng nhận');
  await act(async () => confirm.onPress());
  expect(apiClient.patch).toHaveBeenCalledWith('/workers/me/services/ws1/availability', { isAvailable: false });
});

it('Registration keeps selection across categories, blocks duplicates and submits once (TC-05/06/28)', async () => {
  apiClient.get.mockResolvedValue({ canRequest: true, data: catalog });
  let resolve;
  apiClient.post.mockImplementation(() => new Promise((r) => { resolve = r; }));
  const ui = render(<Register />);
  await waitFor(() => expect(ui.getByText('Sửa chữa máy lạnh')).toBeTruthy());
  expect(ui.getByLabelText('Vệ sinh máy lạnh').props.accessibilityState.disabled).toBe(true);
  fireEvent.press(ui.getByLabelText('Sửa chữa máy lạnh'));
  fireEvent.press(ui.UNSAFE_getByProps({ nativeID: 'service-category-c2' }));
  fireEvent.press(ui.getByLabelText('Thay ổ cắm điện'));
  fireEvent.press(ui.UNSAFE_getByProps({ nativeID: 'service-category-all' }));
  expect(ui.getByText('Đã chọn 2 dịch vụ')).toBeTruthy();
  fireEvent.press(ui.getByText('Gửi đăng ký'));
  fireEvent.press(ui.getByText('Đang gửi…'));
  expect(apiClient.post).toHaveBeenCalledTimes(1);
  expect(apiClient.post).toHaveBeenCalledWith('/workers/me/service-requests', { serviceIds: ['s2', 's3'] });
  await act(async () => resolve({ requestedCount: 2, status: 'PENDING' }));
  await waitFor(() => expect(ui.getByText('Đã gửi đăng ký dịch vụ')).toBeTruthy());
  expect(ui.getByText(/2 dịch vụ đang chờ quản trị viên xét duyệt/)).toBeTruthy();
  expect(ui.getByText('✓ Sửa chữa máy lạnh')).toBeTruthy();
  fireEvent.press(ui.getByText('Xem dịch vụ của tôi'));
  expect(mockBack).toHaveBeenCalled();
});

it('Registration keeps the selection when the request fails (TC-26)', async () => {
  apiClient.get.mockResolvedValue({ canRequest: true, data: catalog });
  apiClient.post.mockRejectedValue(new Error('Không thể kết nối đến máy chủ.'));
  const ui = render(<Register />);
  await waitFor(() => expect(ui.getByText('Sửa chữa máy lạnh')).toBeTruthy());
  fireEvent.press(ui.getByLabelText('Sửa chữa máy lạnh'));
  fireEvent.press(ui.getByText('Gửi đăng ký'));
  await waitFor(() => expect(ui.getByText('Không thể kết nối đến máy chủ.')).toBeTruthy());
  expect(ui.getByText('Đã chọn 1 dịch vụ')).toBeTruthy();
  expect(mockBack).not.toHaveBeenCalled();
});

it('Notifications tab section lists review outcomes and opens My Services (SVC-FIX-02)', async () => {
  const { ServiceNotifications } = require('../src/features/my-services');
  apiClient.get.mockResolvedValue({ items: [
    { eventId: 'e1', type: 'REJECTED', serviceName: 'Bảo trì máy lạnh', reason: 'Thiếu kinh nghiệm', at: '2026-11-30T02:00:00Z' },
    { eventId: 'e2', type: 'APPROVED', serviceName: 'Sửa chữa máy lạnh', at: '2026-11-30T01:00:00Z' },
  ], page: 1, totalPages: 1 });
  const ui = render(<ServiceNotifications />);
  await waitFor(() => expect(ui.getByText('Dịch vụ bị từ chối')).toBeTruthy());
  expect(ui.getByText('Bảo trì máy lạnh · Lý do: Thiếu kinh nghiệm')).toBeTruthy();
  expect(apiClient.get).toHaveBeenCalledWith('/workers/me/service-events', { params: { page: 1 } });
  fireEvent.press(ui.getByText('Dịch vụ đã được duyệt'));
  expect(mockPush).toHaveBeenCalledWith('/(worker)/services');
});

it('warns consistently when online with no active service, without toggling availability (SVC-FIX-10)', async () => {
  apiClient.get.mockResolvedValue({ ...mine, isOnline: true, summary: { ...mine.summary, ACTIVE: 0, INACTIVE: 1 }, data: [view({ status: 'INACTIVE', actions: { deactivate: false, reactivate: true, resubmit: false } })] });
  const ui = render(<MyServices />);
  await waitFor(() => expect(ui.getByText(/không có dịch vụ nào đang hoạt động/)).toBeTruthy());
  expect(apiClient.patch).not.toHaveBeenCalled();
});

test('searches registered services without accents and combines category with status filters', async () => {
  apiClient.get.mockResolvedValue(mine);
  const ui = render(<MyServices />);
  await ui.findByText('Vệ sinh máy lạnh');
  fireEvent.changeText(ui.getByLabelText('Tìm kiếm dịch vụ'), 've sinh may lanh');
  expect(ui.queryByText('Sửa máy giặt')).toBeNull();
  expect(ui.getByText('Vệ sinh máy lạnh')).toBeTruthy();
  fireEvent.press(ui.getByText('Nhóm dịch vụ'));
  fireEvent.press(ui.UNSAFE_getByProps({ nativeID: 'my-services-category-c1' }));
  fireEvent.changeText(ui.getByLabelText('Tìm kiếm dịch vụ'), 'khong co dich vu');
  expect(ui.getByText('Không tìm thấy dịch vụ')).toBeTruthy();
});
