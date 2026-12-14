import React from "react";

import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import WorkerWalletScreen from "../src/features/wallet/WorkerWalletScreen";
import { WalletStatusBanner } from "../src/features/wallet";
import { apiClient } from "../src/services/api/apiClient";

const mockWalletListeners = new Map();
jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
  useFocusEffect: (cb) => require("react").useEffect(cb, [cb]),
}));
jest.mock("expo-crypto", () => ({
  randomUUID: () => "00000000-0000-4000-8000-000000000001",
}));
jest.mock("../src/services/socket/socketService", () => ({
  socketService: {
    connect: jest.fn(),
    on: jest.fn((event, cb) => {
      if (!mockWalletListeners.has(event)) mockWalletListeners.set(event, new Set());
      mockWalletListeners.get(event).add(cb);
    }),
    off: jest.fn((event, cb) => mockWalletListeners.get(event)?.delete(cb)),
  },
}));
jest.mock("../src/services/api/apiClient", () => ({
  apiClient: { get: jest.fn(), post: jest.fn() },
}));
const bank = {
  id: "bank-1",
  bankName: "FixGo Bank",
  holderName: "FIXGO",
  accountNumber: "12345678",
};
const snapshot = {
  balance: 600000,
  minimumBalance: 500000,
  canAcceptOrders: true,
  withdrawable: 100000,
  accounts: [bank],
  payoutAccounts: [],
  transactions: [],
  requests: [],
  pagination: { page: 1, total: 0, totalPages: 0 },
};
beforeEach(() => {
  jest.clearAllMocks();
  mockWalletListeners.clear();
  jest.useFakeTimers();
  apiClient.get.mockResolvedValue({ success: true, data: snapshot });
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});
it("shows actual balance and creates pending deposit with the receiving bank and reference", async () => {
  apiClient.post.mockResolvedValue({
    success: true,
    data: {
      id: "req-1",
      kind: "DEPOSIT",
      amount: 200000,
      status: "PENDING",
      transferCode: "FGREF123",
      platformBankAccount: bank,
    },
  });
  const ui = render(<WorkerWalletScreen />);
  await waitFor(() => expect(ui.getByText("600.000 đ")).toBeTruthy());
  fireEvent.press(ui.getByText("FixGo Bank · FIXGO"));
  fireEvent.changeText(ui.getByLabelText("Số tiền nạp hoặc rút"), "200000");
  fireEvent.press(ui.getByText("Tạo yêu cầu nạp tiền"));
  await waitFor(() => expect(ui.getByText("FGREF123")).toBeTruthy());
  expect(apiClient.post).toHaveBeenCalledWith(
    "/workers/me/wallet/requests",
    expect.objectContaining({
      kind: "DEPOSIT",
      amount: 200000,
      platformBankAccountId: "bank-1",
    }),
  );
  expect(ui.getByText("600.000 đ")).toBeTruthy();
});
it("cannot withdraw without a verified bank and never fabricates a successful transfer", async () => {
  const ui = render(<WorkerWalletScreen />);
  await waitFor(() => expect(ui.getByText("Rút tiền")).toBeTruthy());
  fireEvent.press(ui.getByText("Rút tiền"));
  expect(ui.getByText("Gửi yêu cầu rút tiền")).toBeDisabled();
  expect(ui.getByText("Thêm tài khoản ngân hàng")).toBeTruthy();
  expect(apiClient.post).not.toHaveBeenCalled();
});

it("updates minimumBalance realtime on wallet:policy_updated and allows cancelling a pending deposit", async () => {
  apiClient.get
    .mockResolvedValueOnce({ success: true, data: snapshot })
    .mockResolvedValueOnce({
      success: true,
      data: { ...snapshot, balance: 500000, minimumBalance: 1, canAcceptOrders: true, withdrawable: 499999 },
    })
    .mockResolvedValueOnce({
      success: true,
      data: { ...snapshot, balance: 500000, minimumBalance: 1000000, canAcceptOrders: false, withdrawable: 0 },
    });

  const ui = render(<WorkerWalletScreen />);
  await waitFor(() => expect(ui.getByText(/Ngưỡng nhận đơn hiện tại: > 500\.000 đ/)).toBeTruthy());

  await act(async () => {
    mockWalletListeners.get("wallet:policy_updated")?.forEach((cb) => cb({ minimumBalance: 1 }));
    jest.advanceTimersByTime(150);
  });
  await waitFor(() => expect(ui.getByText(/Ngưỡng nhận đơn hiện tại: > 1 đ/)).toBeTruthy());

  await act(async () => {
    mockWalletListeners.get("wallet:policy_updated")?.forEach((cb) => cb({ minimumBalance: 1000000 }));
    jest.advanceTimersByTime(150);
  });
  await waitFor(() => expect(ui.getByText(/Cần số dư trên 1\.000\.000 đ để nhận đơn/)).toBeTruthy());

  apiClient.post
    .mockResolvedValueOnce({
      success: true,
      data: { id: "req-cancel-1", kind: "DEPOSIT", amount: 200000, status: "PENDING", transferCode: "FGCANCEL", platformBankAccount: bank },
    })
    .mockResolvedValueOnce({
      success: true,
      data: { id: "req-cancel-1", kind: "DEPOSIT", amount: 200000, status: "CANCELLED", transferCode: "FGCANCEL", platformBankAccount: bank },
    });

  fireEvent.press(ui.getByText("200k"));
  fireEvent.press(ui.getByText("Tạo yêu cầu nạp tiền"));
  await waitFor(() => expect(ui.getByText("Hủy yêu cầu nạp")).toBeTruthy());

  fireEvent.press(ui.getByText("Hủy yêu cầu nạp"));
  await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith("/workers/me/wallet/requests/req-cancel-1/cancel"));
  expect(ui.getByText("Yêu cầu nạp ví đã hủy")).toBeTruthy();
});

it("renders WalletStatusBanner warning when balance is below or equal minimumBalance", () => {
  const onPress = jest.fn();
  const ui = render(
    <WalletStatusBanner balance={500000} minimumBalance={1000000} canAcceptOrders={false} onPress={onPress} />,
  );
  expect(ui.getByText("Ví FixGo: 500.000 đ")).toBeTruthy();
  expect(ui.getByText(/Cần số dư > 1\.000\.000 đ để nhận đơn/)).toBeTruthy();
  fireEvent.press(ui.getByText("Ví FixGo: 500.000 đ"));
  expect(onPress).toHaveBeenCalledTimes(1);
});
