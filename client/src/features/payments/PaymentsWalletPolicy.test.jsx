import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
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

beforeEach(() => {
  vi.clearAllMocks();
  walletService.overview.mockResolvedValue({
    walletPolicy: { minimumBalance: 500000 },
    accounts: [],
    requests: [],
    pagination: { page: 1, totalPages: 1 },
  });
  walletService.workers.mockResolvedValue([]);
  walletService.banks.mockResolvedValue([]);
});

afterEach(cleanup);

it("saves the receiving threshold and refreshes the displayed policy", async () => {
  walletService.updatePolicy.mockResolvedValue({ minimumBalance: 1000000 });
  render(<PaymentsWalletPage />);
  const configure = await screen.findByRole("button", {
    name: "Cấu hình ngưỡng nhận việc",
  });
  await waitFor(() => expect(configure.disabled).toBe(false));
  fireEvent.click(configure);
  fireEvent.change(screen.getByLabelText("Mức số dư tối thiểu (VND)"), {
    target: { value: "1000000" },
  });
  walletService.overview.mockResolvedValue({
    walletPolicy: { minimumBalance: 1000000 },
    accounts: [],
    requests: [],
    pagination: { page: 1, total: 0, totalPages: 0 },
  });
  fireEvent.click(screen.getByText("Lưu ngưỡng nhận việc"));
  await waitFor(() =>
    expect(walletService.updatePolicy).toHaveBeenCalledWith({
      minimumBalance: 1000000,
    }),
  );
  await waitFor(() => expect(screen.getByText("> 1.000.000 đ")).toBeTruthy());
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("keeps the current threshold and shows the error if saving fails", async () => {
  walletService.updatePolicy.mockRejectedValue(
    new Error("Chưa lưu được cấu hình"),
  );
  render(<PaymentsWalletPage />);
  const configure = screen.getByRole("button", {
    name: "Cấu hình ngưỡng nhận việc",
  });
  await waitFor(() => expect(configure.disabled).toBe(false));
  fireEvent.click(configure);
  fireEvent.change(screen.getByLabelText("Mức số dư tối thiểu (VND)"), {
    target: { value: "900000" },
  });
  fireEvent.click(screen.getByText("Lưu ngưỡng nhận việc"));
  await screen.findByText("Chưa lưu được cấu hình");
  expect(screen.getByText("> 500.000 đ")).toBeTruthy();
  expect(screen.getByRole("dialog")).toBeTruthy();
});
