import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  fireEvent,
  screen,
  waitFor,
  cleanup,
} from "@testing-library/react";
import PaymentsWalletPage from "./PaymentsWalletPage";
import { walletService } from "./walletService";
vi.mock("./walletService", () => ({
  walletService: {
    overview: vi.fn(),
    updatePolicy: vi.fn(),
    banks: vi.fn(),
    workers: vi.fn(),
    worker: vi.fn(),
    addAccount: vi.fn(),
    setAccount: vi.fn(),
    review: vi.fn(),
    adjust: vi.fn(),
    reveal: vi.fn(),
  },
}));
const pending = {
  id: "req-1",
  kind: "DEPOSIT",
  amount: 600000,
  status: "PENDING",
  workerId: "worker-1",
  transferCode: "FGTEST123",
  worker: {
    fullName: "Thợ kiểm thử",
    user: { phone: "0900000000" },
    workerWallet: { balance: 0 },
  },
  platformBankAccount: { bankName: "QA Bank", accountNumber: "12345678" },
  createdAt: "2026-12-02T00:00:00Z",
};
beforeEach(() => {
  vi.clearAllMocks();
  walletService.overview.mockResolvedValue({
    walletPolicy: { minimumBalance: 500000 },
    accounts: [],
    requests: [pending],
    pagination: { page: 1, totalPages: 1 },
  });
  walletService.workers.mockResolvedValue([]);
  walletService.banks.mockResolvedValue([
    {
      id: "bank-qa",
      name: "QA Bank",
      shortName: "QA Bank",
      code: "QAB",
      isActive: true,
    },
    {
      id: "bank-vcb",
      name: "Ngân hàng Ngoại thương Việt Nam",
      shortName: "Vietcombank",
      code: "VCB",
      isActive: true,
    },
    {
      id: "bank-disabled",
      name: "Ngân hàng đã tắt",
      shortName: "Đã tắt",
      code: "OFF",
      isActive: false,
    },
  ]);
  walletService.addAccount.mockResolvedValue({});
  walletService.review.mockResolvedValue({});
});
afterEach(cleanup);
it("adds a FixGo receiving account with all bank details", async () => {
  render(<PaymentsWalletPage />);
  fireEvent.click(screen.getByText("Thêm tài khoản"));
  await waitFor(() =>
    expect(screen.getByRole("combobox", { name: "Ngân hàng" }).disabled).toBe(
      false,
    ),
  );
  fireEvent.focus(screen.getByRole("combobox", { name: "Ngân hàng" }));
  fireEvent.click(screen.getByRole("option", { name: /QA Bank — QAB/ }));
  fireEvent.change(screen.getByLabelText("Số tài khoản"), {
    target: { value: "12345678" },
  });
  fireEvent.change(screen.getByLabelText("Tên chủ tài khoản"), {
    target: { value: "FIXGO" },
  });
  fireEvent.click(screen.getByText("Lưu tài khoản nhận tiền"));
  await waitFor(() =>
    expect(walletService.addAccount).toHaveBeenCalledWith({
      bankName: "QA Bank",
      bankCode: "QAB",
      accountNumber: "12345678",
      holderName: "FIXGO",
    }),
  );
});
it("requires explicit manual reconciliation without requiring bank transaction reference", async () => {
  render(<PaymentsWalletPage />);
  fireEvent.click(await screen.findByText("Đối soát"));
  expect(screen.getByText(/không tự chuyển tiền ngân hàng/)).toBeTruthy();
  expect(screen.queryByLabelText("Mã giao dịch ngân hàng")).toBeNull();
  fireEvent.change(screen.getByLabelText("Ghi chú / lý do"), {
    target: { value: "Đã đối chiếu sao kê" },
  });
  fireEvent.click(screen.getByText("Xác nhận kết quả đối soát"));
  await waitFor(() =>
    expect(walletService.review).toHaveBeenCalledWith("req-1", {
      status: "APPROVED",
      note: "Đã đối chiếu sao kê",
    }),
  );
});

it("searches banks without Vietnamese accents and autofills the canonical bank code/name", async () => {
  render(<PaymentsWalletPage />);
  fireEvent.click(screen.getByText("Thêm tài khoản"));
  await waitFor(() =>
    expect(screen.getByRole("combobox", { name: "Ngân hàng" }).disabled).toBe(
      false,
    ),
  );
  fireEvent.focus(screen.getByRole("combobox", { name: "Ngân hàng" }));
  await screen.findByRole("option", { name: /Vietcombank — VCB/ });
  expect(screen.queryByRole("option", { name: /Đã tắt/ })).toBeNull();
  fireEvent.change(screen.getByRole("combobox", { name: "Ngân hàng" }), {
    target: { value: "ngoai thuong" },
  });
  expect(
    screen.getByRole("option", { name: /Vietcombank — VCB/ }),
  ).toBeTruthy();
  expect(screen.queryByRole("option", { name: /QA Bank — QAB/ })).toBeNull();
  fireEvent.click(screen.getByRole("option", { name: /Vietcombank — VCB/ }));
  expect(screen.getByText("VCB", { selector: "strong" })).toBeTruthy();
  expect(screen.queryByLabelText("Mã ngân hàng (VD: VCB)")).toBeNull();
});
it("prevents saving when the bank directory cannot load and supports retry", async () => {
  walletService.banks.mockRejectedValueOnce(new Error("Offline"));
  render(<PaymentsWalletPage />);
  fireEvent.click(screen.getByText("Thêm tài khoản"));
  await screen.findByText(/Chưa tải được danh sách ngân hàng/);
  expect(screen.getByText("Lưu tài khoản nhận tiền").disabled).toBe(true);
  fireEvent.click(screen.getByText("Thử lại"));
  await waitFor(() =>
    expect(screen.getByRole("combobox", { name: "Ngân hàng" }).disabled).toBe(
      false,
    ),
  );
  fireEvent.focus(screen.getByRole("combobox", { name: "Ngân hàng" }));
  await screen.findByRole("option", { name: /Vietcombank — VCB/ });
});

it("separates reconciliation and wallet adjustment without losing receiving accounts", async () => {
  render(<PaymentsWalletPage />);
  await screen.findByText("Thợ kiểm thử");
  expect(screen.queryByLabelText("Lý do", { exact: true })).toBeNull();
  fireEvent.click(
    screen.getByRole("button", { name: "Ví & điều chỉnh", exact: true }),
  );
  expect(screen.getByLabelText("Lý do", { exact: true })).toBeTruthy();
  expect(screen.getByText("Tài khoản FixGo", { exact: true })).toBeTruthy();
  expect(walletService.adjust).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "Đối soát nạp / rút", exact: true }),
  );
  expect(screen.getByText("Thợ kiểm thử")).toBeTruthy();
});

it("opens the account form in a dismissible dialog and returns focus to its trigger", async () => {
  render(<PaymentsWalletPage />);
  const trigger = screen.getByRole("button", {
    name: "Thêm tài khoản",
    exact: true,
  });
  trigger.focus();
  fireEvent.click(trigger);
  expect(
    screen.getByRole("dialog", { name: "Thêm tài khoản nhận tiền" }),
  ).toBeTruthy();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(trigger);
  expect(walletService.addAccount).not.toHaveBeenCalled();
});
