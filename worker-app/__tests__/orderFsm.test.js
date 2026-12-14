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
  useLocalSearchParams: () => ({ id: 'order-1', price: '999999', faceVerified: 'true',
  }),
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: (callback) => require('react').useEffect(callback, [callback]),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/features/auth', () => ({ useAuth: () => ({ user: { id: 'user-1' } }),
}));
jest.mock('../src/hooks/useWorkerLocationTracker', () => ({ useWorkerLocationTracker: () => ({
  isTracking: false, startTracking: mockStartTracking, stopTracking: mockStopTracking,
}),
}));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), patch: jest.fn() },
}));
jest.mock('../src/services/api/orderService', () => ({ orderService: { getOrderById: jest.fn() },
}));
jest.mock('../src/services/socket/socketService', () => ({ socketService: {
  joinOrderRoom: jest.fn(), leaveOrderRoom: jest.fn(), on: jest.fn(), off: jest.fn(), emit: jest.fn(),
},
}));
const statusText = (status) => ({ MATCHED: 'Đã nhận đơn', WORKER_EN_ROUTE: 'Thợ đang di chuyển', ARRIVED: 'Thợ đã đến nơi', IN_PROGRESS: 'Đang thực hiện', AWAITING_ACCEPTANCE: 'Chờ nghiệm thu', AWAITING_PAYMENT: 'Chờ thanh toán', COMPLETED: 'Hoàn thành',
  })[status] || status;
const snapshot = (status) => ({ id: 'order-1', status, estimatedPrice: 100000,
  service: { name: 'Dịch vụ từ server' }, customer: { name: 'Khách từ server' }, addressText: 'Địa chỉ server',
});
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

it('loads order by ID and waits for REST acknowledgement before showing travel state', async () => {
  let resolve;
  apiClient.patch.mockImplementation(() => new Promise((done) => { resolve = done; }),
  );
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('Dịch vụ từ server')).toBeTruthy());
  expect(orderService.getOrderById).toHaveBeenCalledWith('order-1');
  fireEvent.press(ui.getByText('BẮT ĐẦU DI CHUYỂN ĐẾN KHÁCH'));
  expect(apiClient.patch).toHaveBeenCalledWith('/orders/order-1/status', { status: 'WORKER_EN_ROUTE',
    travelMode: "MOTORCYCLE",
  });
  expect(ui.queryByText('ĐÃ ĐẾN NƠI')).toBeNull();
  orderService.getOrderById.mockResolvedValue(snapshot('WORKER_EN_ROUTE'));
  await act(async () => resolve({ order: snapshot('WORKER_EN_ROUTE') }));
  expect(ui.getByText('ĐÃ ĐẾN NƠI')).toBeTruthy();
  expect(socketService.emit).not.toHaveBeenCalled();
});
it('restores ARRIVED without silently starting work', async () => {
  orderService.getOrderById.mockResolvedValue(snapshot('ARRIVED'));
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('CHỜ XÁC THỰC THEO ĐƠN')).toBeTruthy(),
  );
  fireEvent.press(ui.getByText('CHỜ XÁC THỰC THEO ĐƠN'));
  expect(apiClient.patch).not.toHaveBeenCalled();
  expect(apiClient.patch).not.toHaveBeenCalled();
  expect(ui.queryByText('BẮT ĐẦU DI CHUYỂN ĐẾN KHÁCH')).toBeNull();
});
it('failed transition refetches instead of inventing a successful state', async () => {
  apiClient.patch.mockRejectedValue(new Error('INVALID_TRANSITION'));
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('BẮT ĐẦU DI CHUYỂN ĐẾN KHÁCH')).toBeTruthy(),
  );
  fireEvent.press(ui.getByText('BẮT ĐẦU DI CHUYỂN ĐẾN KHÁCH'));
  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Chưa cập nhật trạng thái', 'INVALID_TRANSITION',
    ),
  );
  await waitFor(() => expect(orderService.getOrderById).toHaveBeenCalledTimes(2),
  );
  expect(ui.queryByText('ĐÃ ĐẾN NƠI')).toBeNull();
  expect(mockStartTracking).not.toHaveBeenCalled();
});
it('order event triggers a backend reload rather than trusting event status', async () => {
  render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(socketService.on).toHaveBeenCalled());
  const handler = socketService.on.mock.calls.find(([event]) => event === 'order:status_changed',
  )[1];
  await act(async () => handler({ orderId: 'order-1', status: 'COMPLETED' }));
  expect(orderService.getOrderById).toHaveBeenCalledTimes(2);
  expect(apiClient.patch).not.toHaveBeenCalled();
});

it.each(['MATCHED', 'WORKER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT', 'COMPLETED',
])('renders backend %s and its history on reopening', async (status) => {
  orderService.getOrderById.mockResolvedValue({ ...snapshot(status), statusHistory: [{ id: 'h1', status, createdAt: '2026-11-12T00:00:00Z' }],
  });
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText(`Trạng thái: ${statusText(status)}`)).toBeTruthy(),
  );
  fireEvent.press(ui.getByText('Tiến trình đơn hàng'));
  expect(ui.getByText(new RegExp(`^${statusText(status)} ·`))).toBeTruthy();
  if (['AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT', 'COMPLETED'].includes(status)) {
    expect(ui.queryByText('BẮT ĐẦU LÀM & ĐẾM GIỜ')).toBeNull();
    expect(ui.queryByText('BẮT ĐẦU DI CHUYỂN ĐẾN KHÁCH')).toBeNull();
  }
  expect(apiClient.patch).not.toHaveBeenCalled();
});
it.each([401, 403, 404, 500])('detail clears customer and actions after HTTP %s, then retries', async (status) => {
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('Khách từ server')).toBeTruthy());
  orderService.getOrderById.mockRejectedValueOnce(new Error(`HTTP ${status}`),
    );
  const reconnect = socketService.on.mock.calls.find(([event]) => event === 'connect',
    )[1];
  await act(async () => reconnect());
  expect(ui.queryByText('Khách từ server')).toBeNull();
  expect(ui.queryByText('BẮT ĐẦU DI CHUYỂN ĐẾN KHÁCH')).toBeNull();
  fireEvent.press(ui.getByText(`HTTP ${status} — Thử lại`));
  await waitFor(() => expect(ui.getByText('Khách từ server')).toBeTruthy());
},
);
it('AC-08 current proof plus persisted BEFORE enables start once and waits for backend reload', async () => {
  orderService.getOrderById.mockResolvedValue({ ...snapshot('ARRIVED'),
    images: [{ type: 'BEFORE', uploadedAt: new Date().toISOString() }],
    statusHistory: [{ status: 'ARRIVED', createdAt: new Date(Date.now()-10000).toISOString(),
      },
    ],
  });
  apiClient.get.mockResolvedValue({ canVerifyOrder: true, canUseOrderProof: true, orderProof: { id: 'proof-1', purpose: 'ORDER', orderId: 'order-1', templateVersion: 1, consumedAt: null,
    issuedAt: new Date(Date.now()-1000).toISOString(), expiresAt: new Date(Date.now()+300000).toISOString(),
    },
  });
  let finish; apiClient.patch.mockImplementation(() => new Promise((resolve) => { finish = resolve; }),
  );
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('BẮT ĐẦU LÀM & ĐẾM GIỜ')).toBeTruthy(),
  );
  fireEvent.press(ui.getByText('BẮT ĐẦU LÀM & ĐẾM GIỜ'));
  fireEvent.press(ui.getByText('BẮT ĐẦU LÀM & ĐẾM GIỜ'));
  expect(apiClient.patch).toHaveBeenCalledTimes(1);
  expect(apiClient.patch).toHaveBeenCalledWith('/orders/order-1/status', { status: 'IN_PROGRESS',
  });
  expect(ui.queryByText('Đang thực hiện công việc.')).toBeNull();
  orderService.getOrderById.mockResolvedValue(snapshot('IN_PROGRESS'));
  await act(async () => finish({ success: true }));
  expect(ui.getByText('Đang thực hiện công việc.')).toBeTruthy();
});
it('another order proof never enables the start button', async () => {
  orderService.getOrderById.mockResolvedValue(snapshot('ARRIVED'));
  apiClient.get.mockResolvedValue({ orderProof: { id: 'proof-other', purpose: 'ORDER', orderId: 'order-other', templateVersion: 1, consumedAt: null,
    issuedAt: new Date(Date.now()-1000).toISOString(), expiresAt: new Date(Date.now()+300000).toISOString(),
    },
  });
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('CHỜ XÁC THỰC THEO ĐƠN')).toBeTruthy(),
  );
  fireEvent.press(ui.getByText('CHỜ XÁC THỰC THEO ĐƠN')); expect(apiClient.patch).not.toHaveBeenCalled();
});

it('AC-07 valid proof without BEFORE enables camera but never Start or a second face scan', async () => {
  orderService.getOrderById.mockResolvedValue(snapshot('ARRIVED'));
  apiClient.get.mockResolvedValue({ canVerifyOrder: true, canUseOrderProof: true, orderProof: {
    id: 'p', purpose: 'ORDER', orderId: 'order-1', templateVersion: 1, consumedAt: null,
    issuedAt: new Date(Date.now()-1000).toISOString(), expiresAt: new Date(Date.now()+3000).toISOString(),
  },
  });
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('Chụp ảnh trước khi làm')).toBeTruthy(),
  );
  expect(ui.getByText(/Đã check-in khuôn mặt thành công \(còn 00:0[23]\)/),
  ).toBeTruthy();
  expect(ui.getByText('CHỜ ẢNH BEFORE')).toBeDisabled();
  expect(ui.queryByText('CHECK-IN KHUÔN MẶT THỢ (AI FACE)')).toBeNull();
  act(() => jest.advanceTimersByTime(4000));
  expect(ui.queryByText('Chụp ảnh trước khi làm')).toBeNull();
  expect(ui.getByText('CHECK-IN KHUÔN MẶT THỢ (AI FACE)')).toBeTruthy();
});
it('AC-10 start failure refetches persisted BEFORE and never fabricates IN_PROGRESS', async () => {
  orderService.getOrderById.mockResolvedValue({ ...snapshot('ARRIVED'),
    images: [{ type: 'BEFORE', uploadedAt: new Date().toISOString() }],
    statusHistory: [{ status: 'ARRIVED', createdAt: new Date(Date.now()-10000).toISOString(),
      },
    ],
  });
  apiClient.get.mockResolvedValue({ canVerifyOrder: true, canUseOrderProof: true, orderProof: {
    id: 'p', purpose: 'ORDER', orderId: 'order-1', templateVersion: 1, consumedAt: null,
    issuedAt: new Date(Date.now()-1000).toISOString(), expiresAt: new Date(Date.now()+60000).toISOString(),
  },
  });
  apiClient.patch.mockRejectedValueOnce(Error('QUOTE_NOT_APPROVED'));
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('BẮT ĐẦU LÀM & ĐẾM GIỜ')).toBeTruthy(),
  );
  await act(async () => fireEvent.press(ui.getByText('BẮT ĐẦU LÀM & ĐẾM GIỜ')));
  expect(ui.getByText('Máy chủ đã lưu ảnh BEFORE.')).toBeTruthy();
  expect(ui.queryByText('Đang thực hiện công việc.')).toBeNull();
  expect(Alert.alert).toHaveBeenCalledWith('Chưa cập nhật trạng thái', 'Báo giá điều chỉnh chưa được khách duyệt. Ảnh BEFORE đã lưu vẫn được giữ.',
  );
});

it('restores work timer from server start and advances without another start request', async () => {
  orderService.getOrderById.mockResolvedValue({ ...snapshot('IN_PROGRESS'), startedAt: new Date(Date.now() - 65000).toISOString(),
  });
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('00:01:05')).toBeTruthy());
  act(() => jest.advanceTimersByTime(2000));
  expect(ui.getByText('00:01:07')).toBeTruthy();
  expect(apiClient.patch).not.toHaveBeenCalled();
  expect(ui.queryByText('BẮT ĐẦU LÀM & ĐẾM GIỜ')).toBeNull();
});

it('finish requires AFTER and does not send a transition when opening capture', async () => {
  orderService.getOrderById.mockResolvedValue({ ...snapshot('IN_PROGRESS'), startedAt: new Date(Date.now() - 60000).toISOString(),
  });
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('Kết thúc công việc')).toBeTruthy());
  fireEvent.press(ui.getByText('Kết thúc công việc'));
  expect(ui.getByText('Chụp ảnh sau khi làm')).toBeTruthy();
  expect(apiClient.patch).not.toHaveBeenCalled();
});
it('finish persists acceptance before stopping time and survives reopening', async () => {
  const start = new Date(Date.now() - 65000).toISOString();
  const end = new Date().toISOString();
  orderService.getOrderById.mockResolvedValue({ ...snapshot('IN_PROGRESS'), startedAt: start,
    images: [{ type: 'AFTER', uploadedAt: end }],
  });
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('Dừng giờ & gửi nghiệm thu')).toBeTruthy(),
  );
  orderService.getOrderById.mockResolvedValue({ ...snapshot('AWAITING_ACCEPTANCE'), startedAt: start,
    statusHistory: [{ id: 'finish', status: 'AWAITING_ACCEPTANCE', createdAt: end },
    ],
  });
  apiClient.patch.mockResolvedValue({ success: true, order: snapshot('AWAITING_ACCEPTANCE'),
  });
  fireEvent.press(ui.getByText('Dừng giờ & gửi nghiệm thu'));
  await waitFor(() => expect(ui.getByText('Đã kết thúc công việc')).toBeTruthy(),
  );
  expect(apiClient.patch).toHaveBeenCalledWith('/orders/order-1/status', { status: 'AWAITING_ACCEPTANCE',
  });
  expect(ui.getByText('00:01:05')).toBeTruthy();
  act(() => jest.advanceTimersByTime(5000));
  expect(ui.getByText('00:01:05')).toBeTruthy();
  ui.unmount();
  const reopened = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(reopened.getByText('00:01:05')).toBeTruthy());
});

it('failed finish keeps active timer and allows retry', async () => {
  orderService.getOrderById.mockResolvedValue({ ...snapshot('IN_PROGRESS'), startedAt: new Date(Date.now() - 65000).toISOString(),
    images: [{ type: 'AFTER', uploadedAt: new Date().toISOString() }],
  });
  apiClient.patch.mockRejectedValueOnce(new Error('Network unavailable'));
  const ui = render(<WorkerJobDetailScreen />);
  await waitFor(() => expect(ui.getByText('Dừng giờ & gửi nghiệm thu')).toBeTruthy(),
  );
  fireEvent.press(ui.getByText('Dừng giờ & gửi nghiệm thu'));
  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Chưa cập nhật trạng thái', 'Network unavailable',
    ),
  );
  await waitFor(() => expect(ui.getByText('Dừng giờ & gửi nghiệm thu')).toBeEnabled(),
  );
  act(() => jest.advanceTimersByTime(2000));
  expect(ui.getByText('00:01:07')).toBeTruthy();
  expect(ui.queryByText('Đã kết thúc công việc')).toBeNull();
});
