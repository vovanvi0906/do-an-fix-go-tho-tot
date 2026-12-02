import apiClient from "../../services/api/client";
const read = (response) => {
  if (response?.data?.success !== true)
    throw new Error("Phản hồi ví không hợp lệ.");
  return response.data.data;
};
export const walletService = {
  updatePolicy: async (body) =>
    read(await apiClient.patch("/admin/wallet/policy", body)),
  banks: async () => read(await apiClient.get("/banks")),
  workers: async (search) =>
    read(await apiClient.get("/admin/wallet/workers", { params: { search } })),
  worker: async (id, page = 1) =>
    read(
      await apiClient.get(`/admin/wallet/workers/${encodeURIComponent(id)}`, {
        params: { page },
      }),
    ),
  overview: async (params) =>
    read(await apiClient.get("/admin/wallet", { params })),
  addAccount: async (body) =>
    read(await apiClient.post("/admin/wallet/accounts", body)),
  setAccount: async (id, isActive) =>
    read(
      await apiClient.patch(
        `/admin/wallet/accounts/${encodeURIComponent(id)}`,
        { isActive },
      ),
    ),
  review: async (id, body) =>
    read(
      await apiClient.post(
        `/admin/wallet/requests/${encodeURIComponent(id)}/review`,
        body,
      ),
    ),
  reveal: async (id) =>
    read(
      await apiClient.post(
        `/admin/wallet/requests/${encodeURIComponent(id)}/reveal`,
      ),
    ),
  adjust: async (body) =>
    read(await apiClient.post("/admin/wallet/adjustments", body)),
};
