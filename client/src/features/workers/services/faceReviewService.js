import apiClient from "../../../services/api/client";
const unwrap = (response) => response?.data?.data || response?.data || response;
const root = (id) => `/admin/workers/${encodeURIComponent(id)}/face`;
export const faceReviewService = {
  async images(id, requestId, signal) {
    return unwrap(await apiClient.get(`${root(id)}/review-request/${encodeURIComponent(requestId)}/images`, { signal }));
  },
  async workers({ search = '', page = 1 } = {}, signal) {
    // Use real records only; review screens must surface API failures.
    const response = await apiClient.get('/admin/workers', {
      params: { approvalStatus: 'APPROVED', search, page, limit: 10 }, signal,
    });
    return response.data;
  },
  async pending(id, signal) {
    return unwrap(
      await apiClient.get(`${root(id)}/review-request`, { signal }),
    );
  },
  async approve(id, body) {
    return unwrap(await apiClient.post(`${root(id)}/identity-reviews`, body));
  },
  async reject(id, body) {
    return unwrap(
      await apiClient.post(`${root(id)}/review-request/reject`, body),
    );
  },
};
