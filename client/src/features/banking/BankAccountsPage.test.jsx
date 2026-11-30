import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import BankAccountsPage from "./BankAccountsPage";
import { bankingService as api } from "./bankingService";
vi.mock("./bankingService", () => ({
  bankingService: {
    catalog: vi.fn(),
    saveBank: vi.fn(),
    reviews: vi.fn(),
    detail: vi.fn(),
    reveal: vi.fn(),
    review: vi.fn(),
    evidence: vi.fn(),
  },
  bankingError: (err) => err.message,
  bankStatusLabels: { PENDING: "Chờ xác minh", VERIFIED: "Đã xác minh" },
}));
afterEach(cleanup);
const item = {
  id: "v1",
  evidenceId: "proof-a",
  version: 1,
  holderName: "DANG VAN AN",
  workerName: "Đặng Văn An",
  bankCode: "TEST",
  bankName: "Ngân hàng kiểm thử",
  maskedAccountNumber: "•••• 7890",
  status: "PENDING",
  updatedAt: "2026-11-30T00:00:00Z",
};
beforeEach(() => {
  vi.clearAllMocks();
  api.reviews.mockResolvedValue({ items: [item], total: 1, totalPages: 1 });
  api.detail.mockResolvedValue({
    version: item,
    workerName: item.workerName,
    revision: 1,
    current: null,
    isLatest: true,
    audits: [],
  });
  api.catalog.mockResolvedValue([]);
  api.saveBank.mockResolvedValue({});
  api.review.mockResolvedValue({});
  api.evidence.mockResolvedValue({ url: "https://evidence.invalid/test" });
  api.reveal.mockResolvedValue({ accountNumber: "001234567890" });
});
describe("Bank account admin workflow", () => {
  it("requires ownership attestation before approving and sends the expected revision", async () => {
    render(<BankAccountsPage />);
    fireEvent.click(await screen.findByText("Xem xét"));
    const approve = await screen.findByText("Xác minh và duyệt");
    expect(approve.disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.change(screen.getByLabelText("Ghi chú đối soát bằng chứng"), {
      target: { value: "Đã đối chiếu bằng chứng fixture." },
    });
    expect(approve.disabled).toBe(false);
    fireEvent.click(approve);
    await waitFor(() =>
      expect(api.review).toHaveBeenCalledWith("v1", {
        decision: "VERIFIED",
        expectedRevision: 1,
        ownershipConfirmed: true,
        evidenceReviewNote: "Đã đối chiếu bằng chứng fixture.",
      }),
    );
  });
  it("reveals full account only through the audited endpoint", async () => {
    render(<BankAccountsPage />);
    fireEvent.click(await screen.findByText("Xem xét"));
    const reveal = await screen.findByText("Xem số tài khoản để đối soát");
    expect(screen.queryByText("001234567890")).toBeNull();
    fireEvent.click(reveal);
    expect(await screen.findByText("001234567890")).toBeTruthy();
    expect(api.reveal).toHaveBeenCalledWith("v1");
  });
  it("requires a nonblank reason for requesting corrections", async () => {
    render(<BankAccountsPage />);
    fireEvent.click(await screen.findByText("Xem xét"));
    const reject = await screen.findByText("Yêu cầu bổ sung");
    expect(reject.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Lý do cần bổ sung"), {
      target: { value: "Cần đối chiếu ngân hàng." },
    });
    fireEvent.click(reject);
    await waitFor(() =>
      expect(api.review).toHaveBeenCalledWith("v1", {
        decision: "REJECTED",
        expectedRevision: 1,
        reason: "Cần đối chiếu ngân hàng.",
      }),
    );
  });
  it("saves backend-managed bank catalog without inventing account rules", async () => {
    render(<BankAccountsPage />);
    fireEvent.click(screen.getByText("Danh mục ngân hàng"));
    fireEvent.change(screen.getByLabelText("Mã ngân hàng"), {
      target: { value: "TEST" },
    });
    fireEvent.change(screen.getByLabelText("Tên ngân hàng"), {
      target: { value: "Ngân hàng kiểm thử" },
    });
    fireEvent.click(screen.getByText("Lưu ngân hàng"));
    await waitFor(() =>
      expect(api.saveBank).toHaveBeenCalledWith(null, {
        code: "TEST",
        name: "Ngân hàng kiểm thử",
        isActive: true,
        accountLengths: [],
      }),
    );
  });
});
