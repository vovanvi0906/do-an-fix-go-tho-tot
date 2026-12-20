import React from 'react';
import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import WorkerWalletScreen from '../src/features/wallet/WorkerWalletScreen';
import { apiClient } from '../src/services/api/apiClient';

const mockListeners = new Map();
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
  useFocusEffect: (cb) => require('react').useEffect(cb, [cb]),
}));
jest.mock('expo-crypto', () => ({
  randomUUID: () => '00000000-0000-4000-8000-000000000009',
}));
jest.mock('../src/services/socket/socketService', () => ({
  socketService: {
    connect: jest.fn(),
    on: jest.fn((event, cb) => {
      if (!mockListeners.has(event)) mockListeners.set(event, new Set());
      mockListeners.get(event).add(cb);
    }),
    off: jest.fn((event, cb) => mockListeners.get(event)?.delete(cb)),
  },
}));
jest.mock('../src/services/api/apiClient', () => ({
  apiClient: { get: jest.fn(), post: jest.fn() },
}));

const bank = {
  id: 'bank-1',
  bankName: 'Ngân hàng TMCP Quân đội',
  bankCode: 'MB',
  holderName: 'SYNTHETIC QA',
  accountNumber: '0000000000',
};

const pendingReq = {
  id: 'req-dep-1',
  kind: 'DEPOSIT',
  amount: 10000,
  status: 'PENDING',
  transferCode: 'FG7AB0E4C7AB5D4C098233',
  platformBankAccount: bank,
  createdAt: '2026-12-02T18:11:12.000Z',
};

const approvedReq = {
  ...pendingReq,
  status: 'APPROVED',
  reviewNote: 'Đã nhận tiền chuyển khoản',
};

const baseSummary = {
  balance: 500000,
  minimumBalance: 1,
  canAcceptOrders: true,
  withdrawable: 499999,
  hasActiveOrder: false,
  accounts: [bank],
  payoutAccounts: [],
  transactions: [],
  requests: [],
  pagination: { page: 1, total: 0, totalPages: 0 },
};

beforeEach(() => {
  jest.clearAllMocks();
  apiClient.get.mockReset();
  apiClient.post.mockReset();
  mockListeners.clear();
  jest.useFakeTimers();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('transitions live from PENDING QR card to APPROVED receipt + success banner when admin approves', async () => {
  apiClient.get
    .mockResolvedValueOnce({ success: true, data: baseSummary })
    .mockResolvedValueOnce({ success: true, data: { ...baseSummary, requests: [pendingReq] } })
    .mockResolvedValueOnce({
      success: true,
      data: {
        ...baseSummary,
        balance: 510000,
        withdrawable: 509999,
        requests: [approvedReq],
        transactions: [{ id: 'tx-1', type: 'DEPOSIT', amount: 10000, balanceAfter: 510000, createdAt: '2026-12-02T18:19:00.000Z', note: 'Đã duyệt' }],
      },
    });
  apiClient.post.mockResolvedValueOnce({ success: true, data: pendingReq });

  const ui = render(<WorkerWalletScreen />);
  await waitFor(() => expect(ui.getByText('500.000 ₫')).toBeTruthy());

  fireEvent.changeText(ui.getByLabelText('Số tiền nạp hoặc rút'), '10000');
  fireEvent.press(ui.getByText('Tạo yêu cầu nạp tiền'));
  await waitFor(() => expect(ui.getByText('Thông tin chuyển khoản nạp ví')).toBeTruthy());
  expect(ui.getByText('Hủy yêu cầu nạp')).toBeTruthy();

  await act(async () => {
    mockListeners.get('wallet:updated')?.forEach((cb) => cb({ reason: 'wallet_request_reviewed', status: 'APPROVED' }));
    jest.advanceTimersByTime(150);
  });

  await waitFor(() => expect(ui.getByText('510.000 ₫')).toBeTruthy());
  expect(ui.getByText('Nạp tiền thành công')).toBeTruthy();
  expect(ui.getByText('+10.000 ₫ vừa cộng')).toBeTruthy();
  expect(ui.getByText('Yêu cầu nạp ví đã được duyệt')).toBeTruthy();
  expect(ui.queryByText('Thông tin chuyển khoản nạp ví')).toBeNull();
  expect(ui.queryByText('Hủy yêu cầu nạp')).toBeNull();

  fireEvent.press(ui.getByText('Lịch sử ví (1)'));
  expect(ui.getByText(/Số dư sau: 510\.000 ₫/)).toBeTruthy();

  fireEvent.press(ui.getByLabelText('Đóng chi tiết'));
  expect(ui.queryByText('Yêu cầu nạp ví đã được duyệt')).toBeNull();
  fireEvent.press(ui.getByLabelText('Đóng thông báo ví'));
  expect(ui.queryByText('Nạp tiền thành công')).toBeNull();
});

it('auto-surfaces active PENDING deposit on screen open and supports quick shortfall preset', async () => {
  apiClient.get.mockResolvedValue({
    success: true,
    data: {
      ...baseSummary,
      balance: 200000,
      minimumBalance: 500000,
      canAcceptOrders: false,
      withdrawable: 0,
      requests: [pendingReq],
    },
  });

  const ui = render(<WorkerWalletScreen />);
  await waitFor(() => expect(ui.getByText('1 chờ duyệt')).toBeTruthy());
  expect(ui.getByText('Thông tin chuyển khoản nạp ví')).toBeTruthy();
  fireEvent.press(ui.getByText('Đủ ngưỡng'));
  expect(ui.getByLabelText('Số tiền nạp hoặc rút').props.value).toBe('310000');
  fireEvent.press(ui.getByLabelText('Đóng chi tiết'));
  expect(ui.queryByText('Thông tin chuyển khoản nạp ví')).toBeNull();
});
