import apiClient from "../../services/api/client";
const base = "/admin/banking";
const unwrap = (response) => {
  if (response?.data?.success !== true)
    throw new Error("Phản hồi ngân hàng không hợp lệ.");
  return response.data.data;
};
export const bankingService = {
  evidence: async (id) =>
    unwrap(await apiClient.get(`${base}/evidence/${encodeURIComponent(id)}`)),
  catalog: async () => unwrap(await apiClient.get(`${base}/banks`)),
  saveBank: async (id, body) =>
    unwrap(
      await (id
        ? apiClient.patch(`${base}/banks/${encodeURIComponent(id)}`, body)
        : apiClient.post(`${base}/banks`, body)),
    ),
  reviews: async (status, page, filters = {}) =>
    unwrap(
      await apiClient.get(`${base}/reviews`, {
        params: { status, page, ...filters },
      }),
    ),
  detail: async (id) =>
    unwrap(await apiClient.get(`${base}/versions/${encodeURIComponent(id)}`)),
  reveal: async (id) =>
    unwrap(
      await apiClient.post(`${base}/versions/${encodeURIComponent(id)}/reveal`),
    ),
  review: async (id, body) =>
    unwrap(
      await apiClient.post(
        `${base}/versions/${encodeURIComponent(id)}/review`,
        body,
      ),
    ),
};
export const bankingError = (err) => {
  const message = err?.response?.data?.message;
  return typeof message === "string"
    ? message
    : err?.friendlyMessage ||
        err?.message ||
        "Không thể xử lý. Vui lòng thử lại.";
};
export const bankStatusLabels = {
  PENDING: "Chờ xác minh",
  VERIFIED: "Đã xác minh",
  REJECTED: "Cần bổ sung",
  SUPERSEDED: "Đã thay bằng bản mới",
};
