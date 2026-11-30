import apiClient from '../../../services/api/client';

const base = '/admin/worker-service-requests';
const enc = encodeURIComponent;

export const workerServiceRequestsService = {
  async list(filters) {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v != null));
    return (await apiClient.get(base, { params })).data;
  },
  async workerDetail(workerId) {
    return (await apiClient.get(`${base}/workers/${enc(workerId)}`)).data;
  },
  async approve(id, expectedVersion) {
    return (await apiClient.patch(`${base}/${enc(id)}/approve`, { expectedVersion })).data;
  },
  async reject(id, reason, expectedVersion) {
    return (await apiClient.patch(`${base}/${enc(id)}/reject`, { reason, expectedVersion })).data;
  },
  async bulkApprove(ids) {
    return (await apiClient.post(`${base}/bulk-approve`, { ids })).data;
  },
  async categories() {
    const res = (await apiClient.get('/service-categories')).data;
    return Array.isArray(res) ? res : res?.data || [];
  },
};

export const errorMessage = (err, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') => {
  const data = err?.response?.data;
  const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
  return message || err?.friendlyMessage || err?.message || fallback;
};
