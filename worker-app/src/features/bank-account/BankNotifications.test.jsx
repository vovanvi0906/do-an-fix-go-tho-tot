import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import BankNotifications from "./BankNotifications";
import { bankAccountService as api } from "./bankAccountService";
import { socketService } from "../../services/socket/socketService";
const mockPush = jest.fn();
let mockUser;
jest.mock("../auth", () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: (cb) => require("react").useEffect(cb, [cb]),
}));
jest.mock("../../services/socket/socketService", () => ({
  socketService: { on: jest.fn(), off: jest.fn() },
}));
jest.mock("../../services/api/apiClient", () => ({
  apiClient: { get: jest.fn() },
}));
beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { id: "worker-a" };
  jest
    .spyOn(api, "events")
    .mockResolvedValue({
      items: [
        {
          eventId: "event-a",
          accountId: "account-a",
          type: "VERIFIED",
          lastFour: "7890",
          at: "2026-11-30T00:00:00Z",
        },
      ],
      totalPages: 1,
    });
});
afterEach(() => jest.restoreAllMocks());
test("real-time refetch stays deduplicated and opens bank management", async () => {
  const ui = render(<BankNotifications />);
  const title = "Tài khoản đã được xác minh thủ công";
  await waitFor(() => expect(ui.getByText(title)).toBeTruthy());
  const callback = socketService.on.mock.calls.find(
    (call) => call[0] === "bank-account:changed",
  )[1];
  await act(async () => {
    callback();
    callback();
  });
  expect(ui.getAllByText(title)).toHaveLength(1);
  fireEvent.press(ui.getByText(title));
  expect(mockPush).toHaveBeenCalledWith("/(worker)/bank-account");
});
test("account change discards previous account notifications", async () => {
  const ui = render(<BankNotifications />);
  await ui.findByText("Tài khoản đã được xác minh thủ công");
  mockUser = { id: "worker-b" };
  api.events.mockResolvedValue({ items: [], totalPages: 0 });
  ui.rerender(<BankNotifications />);
  await ui.findByText("Chưa có cập nhật tài khoản ngân hàng.");
  expect(ui.queryByText("Tài khoản đã được xác minh thủ công")).toBeNull();
});
