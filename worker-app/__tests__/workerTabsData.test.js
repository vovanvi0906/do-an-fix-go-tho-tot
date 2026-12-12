import React from "react";
import { render, waitFor, fireEvent } from "@testing-library/react-native";
import Jobs from "../app/(worker)/(tabs)/jobs";
import Earnings from "../app/(worker)/(tabs)/earnings";
import Notifications from "../app/(worker)/(tabs)/notifications";
import { apiClient } from "../src/services/api/apiClient";
jest.mock("../src/features/bank-account/BankNotifications", () => () => null);
const mockPush = jest.fn(),
  mockNavigate = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate }),
  useFocusEffect: (cb) => require("react").useEffect(cb, [cb]),
}));
jest.mock("../src/features/auth", () => ({
  useAuth: () => ({ user: { id: "worker" } }),
}));
jest.mock("../src/services/api/apiClient", () => ({
  apiClient: { get: jest.fn(), patch: jest.fn() },
}));
jest.mock("../src/services/socket/socketService", () => ({
  socketService: { on: jest.fn(), off: jest.fn() },
}));
const order = {
  id: "order-123456",
  status: "COMPLETED",
  service: { name: "Sửa điện" },
  addressText: "Địa chỉ khách",
  estimatedPrice: 200000,
  updatedAt: "2026-11-15T01:00:00Z",
  payment: {
    status: "PAID",
    workerPayoutAmount: 170000,
    commissionAmount: 30000,
    paidAt: "2026-11-15T01:00:00Z",
  },
};
const result = (data) => ({
  data,
  pagination: { page: 1, total: data.length, totalPages: 1 },
});
beforeEach(() => {
  jest.clearAllMocks();
  apiClient.get.mockResolvedValue(result([order]));
});
it("jobs uses backend orders and opens the selected order by ID", async () => {
  const ui = render(<Jobs />);
  await waitFor(() => expect(ui.getByText("Sửa điện")).toBeTruthy());
  fireEvent.press(ui.getByText("Sửa điện"));
  expect(mockPush).toHaveBeenCalledWith("/(worker)/job/order-123456");
  expect(apiClient.get).toHaveBeenCalledWith("/orders", {
    params: { page: 1, limit: 20 },
  });
});
it("earnings uses the server aggregate instead of summing one page", async () => {
  apiClient.get.mockResolvedValue({ success: true, data: { summary: { gross: '200000', commission: '30000', net: '170000', count: 55 }, data: [order], pagination: { page: 1, total: 55, totalPages: 3 } } });
  const ui = render(<Earnings />);
  await waitFor(() => expect(ui.getByText("170.000 đ")).toBeTruthy());
  expect(ui.getByText(/Không phải số dư hoặc tiền đã chuyển/)).toBeTruthy();
  expect(apiClient.get).toHaveBeenCalledWith('/workers/me/earnings', expect.objectContaining({ params: expect.objectContaining({ page: 1 }) }));
});

it("updates show actual order status and a retry after network failure", async () => {
  apiClient.get.mockRejectedValue(Error("Mất kết nối"));
  const ui = render(<Notifications />);
  await waitFor(() => expect(ui.getByText("Mất kết nối")).toBeTruthy());
  apiClient.get.mockResolvedValue({ items: [{ id: 'notification-order', category: 'JOB', type: 'ORDER_COMPLETED', title: 'Hoàn thành', body: 'Sửa điện', target: 'ORDER', targetId: order.id, createdAt: order.updatedAt, readAt: order.updatedAt }], unreadCount: 0, pagination: { page: 1, totalPages: 1, total: 1 } });
  fireEvent.press(ui.getByText("Thử lại"));
  await waitFor(() => expect(ui.getByText("Hoàn thành")).toBeTruthy());
  fireEvent.press(ui.getByText("Hoàn thành"));
  await waitFor(() => expect(mockPush).toHaveBeenCalled());
  expect(mockPush).toHaveBeenCalledWith("/(worker)/job/order-123456");
});

it('jobs filters an exact day on the server and displays the service group', async () => {
  apiClient.get.mockResolvedValue(result([{ ...order, createdAt: '2026-12-04T03:00:00Z', category: { name: 'Điện dân dụng' } }]));
  const ui = render(<Jobs />);
  await waitFor(() => expect(ui.getByText('Nhóm dịch vụ: Điện dân dụng')).toBeTruthy());
  jest.useFakeTimers({ now: new Date(2026, 11, 4, 12) });
  fireEvent.press(ui.getByLabelText('Chọn ngày công việc'));
  fireEvent.press(ui.getByLabelText('Chọn ngày 4/12/2026'));
  jest.useRealTimers();
  const from = new Date(2026, 11, 4).toISOString();
  const to = new Date(2026, 11, 5).toISOString();
  await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/orders', { params: { page: 1, limit: 20, fromDate: from, toDate: to } }));
});

it('closes the calendar without changing the date filter', async () => {
  const ui = render(<Jobs />);
  await waitFor(() => expect(ui.getByText('Sửa điện')).toBeTruthy());
  fireEvent.press(ui.getByLabelText('Chọn ngày công việc'));
  fireEvent.press(ui.getByText('Đóng'));
  expect(ui.getByText('Chọn ngày trên lịch', { exact: false })).toBeTruthy();
  expect(ui.queryByLabelText('Ngày cần lọc')).toBeNull();
});
