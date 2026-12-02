import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { DirectPaymentCard } from "../src/features/orders/components/DirectPaymentCard";
import { orderService } from "../src/services/api/orderService";
jest.mock("@expo/vector-icons", () => ({ Ionicons: "Ionicons" }));
jest.mock("../src/services/api/orderService", () => ({
  orderService: { payOrder: jest.fn() },
}));
const order = { id: "order-1", status: "AWAITING_PAYMENT", finalPrice: 100000 };
beforeEach(() => jest.clearAllMocks());
it.each([
  ["CASH", "Trả tiền mặt cho thợ"],
  ["BANK_TRANSFER", "Chuyển khoản riêng cho thợ"],
])(
  "confirms direct %s payment only after an explicit second action",
  async (method, label) => {
    orderService.payOrder.mockResolvedValue({
      success: true,
      order: { id: order.id, status: "COMPLETED" },
    });
    const reload = jest.fn();
    const ui = render(<DirectPaymentCard order={order} onUpdated={reload} />);
    fireEvent.press(ui.getByText(label));
    fireEvent.press(ui.getByText("Tôi đã thanh toán cho thợ"));
    expect(orderService.payOrder).not.toHaveBeenCalled();
    expect(ui.getByText(/không tự chuyển tiền ngân hàng/)).toBeTruthy();
    fireEvent.press(ui.getByText("Xác nhận đã trả đủ tiền"));
    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(orderService.payOrder).toHaveBeenCalledWith(order.id, method);
  },
);
it("does not submit offline or for a completed order", () => {
  const ui = render(
    <DirectPaymentCard order={order} disabled onUpdated={jest.fn()} />,
  );
  expect(ui.getByText("Tôi đã thanh toán cho thợ")).toBeDisabled();
  ui.rerender(
    <DirectPaymentCard
      order={{ ...order, status: "COMPLETED" }}
      onUpdated={jest.fn()}
    />,
  );
  expect(ui.queryByText("Tôi đã thanh toán cho thợ")).toBeNull();
});
it("keeps error in the confirmation dialog after rejected settlement", async () => {
  orderService.payOrder.mockRejectedValue(
    new Error("Số dư ví thợ chưa đủ phí"),
  );
  const reload = jest.fn();
  const ui = render(<DirectPaymentCard order={order} onUpdated={reload} />);
  fireEvent.press(ui.getByText("Tôi đã thanh toán cho thợ"));
  fireEvent.press(ui.getByText("Xác nhận đã trả đủ tiền"));
  await waitFor(() =>
    expect(ui.getByText("Số dư ví thợ chưa đủ phí")).toBeTruthy(),
  );
  expect(reload).toHaveBeenCalled();
});
