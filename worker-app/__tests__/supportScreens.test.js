import React from 'react';
import { render, waitFor, fireEvent, act } from '@testing-library/react-native';

import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import HelpCenter from '../app/(worker)/support/index';
import CreateTicket from '../app/(worker)/support/new';
import MyTickets from '../app/(worker)/support/tickets';
import TicketDetail from '../app/(worker)/support/[id]';
import { apiClient } from '../src/services/api/apiClient';

const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockParams = {};
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (cb) => require('react').useEffect(cb, [cb]),
  Stack: { Screen: () => null },
}));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), post: jest.fn() } }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: { on: jest.fn(), off: jest.fn() } }));
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'req-fixed-0001') }));

const ticket = { id: 't1', ticketCode: 'HT261130-ABCDE', subject: 'Chưa nhận thu nhập', category: 'PAYMENT', status: 'OPEN',
  description: 'Mô tả', order: null, createdAt: '2026-11-30T01:00:00Z', lastActivityAt: '2026-11-30T01:00:00Z',
  attachments: [], canReply: true, canClose: false, hasUnreadUpdate: false };
beforeEach(() => { jest.clearAllMocks(); mockParams = {}; jest.spyOn(Alert, 'alert').mockImplementation(() => {}); });

it('Help Center searches FAQ without diacritics and shows a no-result state', () => {
  const ui = render(<HelpCenter />);
  fireEvent.changeText(ui.getByLabelText('Tìm kiếm câu hỏi thường gặp'), 'phi nen tang');
  expect(ui.getByText('Phí nền tảng được tính như thế nào?')).toBeTruthy();
  fireEvent.changeText(ui.getByLabelText('Tìm kiếm câu hỏi thường gặp'), 'zzzz');
  expect(ui.getByText('Không tìm thấy câu hỏi phù hợp')).toBeTruthy();
});

it('Create screen validates, sends once, never sends requesterId, and opens the backend ticket', async () => {
  let resolve;
  apiClient.post.mockImplementation(() => new Promise((r) => { resolve = r; }));
  mockParams = { category: 'PAYMENT' };
  const ui = render(<CreateTicket />);
  fireEvent.press(ui.getByText('Gửi yêu cầu hỗ trợ'));
  expect(ui.getByText('Vui lòng nhập tiêu đề.')).toBeTruthy();
  expect(apiClient.post).not.toHaveBeenCalled();
  fireEvent.changeText(ui.getByPlaceholderText('Ví dụ: Chưa nhận được thu nhập đơn hôm qua'), 'Chưa nhận thu nhập');
  fireEvent.changeText(ui.getByPlaceholderText(/Mô tả vấn đề/), 'Đơn hôm qua chưa ghi nhận thu nhập.');
  fireEvent.press(ui.getByText('Gửi yêu cầu hỗ trợ'));
  fireEvent.press(ui.getByText('Đang gửi…'));
  expect(apiClient.post).toHaveBeenCalledTimes(1);
  const [url, body] = apiClient.post.mock.calls[0];
  expect(url).toBe('/support/tickets');
  expect(body).toMatchObject({ category: 'PAYMENT', clientRequestId: 'req-fixed-0001' });
  expect(body.requesterId).toBeUndefined();
  await act(async () => resolve({ duplicate: false, ticket }));
  expect(mockReplace).toHaveBeenCalledWith('/(worker)/support/t1');
  expect(Alert.alert).toHaveBeenCalledWith('Đã gửi yêu cầu hỗ trợ', expect.stringContaining('HT261130-ABCDE'));
});

it('Create screen keeps the form and shows the error when offline', async () => {
  apiClient.post.mockRejectedValue(new Error('Không thể kết nối đến máy chủ.'));
  mockParams = { category: 'TECHNICAL' };
  const ui = render(<CreateTicket />);
  expect(ui.getByText(/Báo cáo lỗi sẽ kèm/)).toBeTruthy();
  fireEvent.changeText(ui.getByPlaceholderText('Ví dụ: Chưa nhận được thu nhập đơn hôm qua'), 'Ứng dụng bị treo');
  fireEvent.changeText(ui.getByPlaceholderText(/Mô tả vấn đề/), 'Bấm bắt đầu thì ứng dụng bị treo.');
  fireEvent.press(ui.getByText('Gửi yêu cầu hỗ trợ'));
  await waitFor(() => expect(ui.getByText('Không thể kết nối đến máy chủ.')).toBeTruthy());
  expect(apiClient.post.mock.calls[0][1].technicalContext).toMatchObject({ platform: expect.any(String) });
  expect(mockReplace).not.toHaveBeenCalled();
});

it('My tickets distinguishes API error from empty and filters server-side', async () => {
  apiClient.get.mockRejectedValueOnce(new Error('Lỗi máy chủ'));
  const ui = render(<MyTickets />);
  await waitFor(() => expect(ui.getByText('Không thể tải yêu cầu hỗ trợ')).toBeTruthy());
  apiClient.get.mockResolvedValue({ data: [ticket], pagination: { page: 1, totalPages: 1 } });
  fireEvent.press(ui.getByText('Thử lại'));
  await waitFor(() => expect(ui.getByText('HT261130-ABCDE')).toBeTruthy());
  apiClient.get.mockResolvedValue({ data: [], pagination: { page: 1, totalPages: 1 } });
  fireEvent.press(ui.getAllByText('Đã đóng')[0]);
  await waitFor(() => expect(ui.getByText('Chưa có yêu cầu nào đã đóng.')).toBeTruthy());
  expect(apiClient.get).toHaveBeenLastCalledWith('/support/tickets', { params: { status: 'CLOSED', page: 1, limit: 10 } });
});

it('Detail shows staff reply as FixGo Hỗ trợ, marks read, and blocks replies when closed', async () => {
  mockParams = { id: 't1' };
  apiClient.get.mockResolvedValue({ ticket: { ...ticket, status: 'CLOSED', canReply: false }, messages: [
    { id: 'm1', body: 'Chúng tôi đã kiểm tra.', createdAt: '2026-11-30T02:00:00Z', sender: { isMine: false, isStaff: true, displayName: 'FixGo Hỗ trợ' } }] });
  apiClient.post.mockResolvedValue({ success: true });
  const ui = render(<TicketDetail />);
  await waitFor(() => expect(ui.getByText('Chúng tôi đã kiểm tra.')).toBeTruthy());
  expect(ui.getByText('FixGo Hỗ trợ')).toBeTruthy();
  expect(ui.getByText(/Yêu cầu đã đóng/)).toBeTruthy();
  expect(apiClient.post).toHaveBeenCalledWith('/support/tickets/t1/read');
});
