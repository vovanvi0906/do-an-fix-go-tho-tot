import { apiClient } from "../../services/api/apiClient";
const root = "/workers/me/bank-accounts";
const unwrap = (response) => {
  if (response?.success !== true || response.data == null)
    throw new Error("Chưa đọc được dữ liệu ngân hàng từ máy chủ.");
  return response.data;
};
export const bankAccountService = {
  getMine: async () => unwrap(await apiClient.get(root)),
  getAccount: async (id) =>
    unwrap(await apiClient.get(`${root}/${encodeURIComponent(id)}`)),
  getBanks: async () => unwrap(await apiClient.get("/banks")),
  events: async (page) =>
    unwrap(await apiClient.get(`${root}/events`, { params: { page } })),
  sendOtp: async (input) =>
    unwrap(await apiClient.post(`${root}/otp`, input, { timeout: 30000 })),
  submit: async (input) =>
    unwrap(await apiClient.post(root, input, { timeout: 30000 })),
  sendActionOtp: async (input) =>
    unwrap(
      await apiClient.post(`${root}/action-otp`, input, { timeout: 30000 }),
    ),
  action: async (input) =>
    unwrap(await apiClient.post(`${root}/actions`, input, { timeout: 30000 })),
  readEvidence: async (id) =>
    unwrap(await apiClient.get(`${root}/evidence/${encodeURIComponent(id)}`)),
  async uploadEvidence(file) {
    const form = new FormData();
    if (file.uri.startsWith("blob:") || file.uri.startsWith("data:"))
      form.append(
        "evidence",
        await (await fetch(file.uri)).blob(),
        file.fileName || "bank-evidence.jpg",
      );
    else
      form.append("evidence", {
        uri: file.uri,
        name: file.fileName || "bank-evidence.jpg",
        type: file.mimeType || "image/jpeg",
      });
    return unwrap(
      await apiClient.post(`${root}/evidence`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 30000,
      }),
    );
  },
};
export const BANK_ACCOUNT_EVENT = "bank-account:changed";
export const bankStatusLabels = {
  PENDING: "Đã lưu",
  VERIFIED: "Đã xác minh thủ công",
  REJECTED: "Cần bổ sung",
  SUPERSEDED: "Đã thay bằng bản mới",
};
// Preserve a trailing space while typing so the next word can be entered naturally.
export function formatHolderInput(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "D")
    .toUpperCase()
    .replace(/[.'-]/g, " ")
    .replace(/\s+/g, " ")
    .trimStart();
}
export function normalizeHolder(value) { return formatHolderInput(value).trim(); }
