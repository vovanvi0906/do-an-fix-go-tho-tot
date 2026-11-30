import apiClient from '../../../services/api/client';

const base = '/admin/support';
const enc = encodeURIComponent;

// Only shapes requests; identity/role come from the bearer token and are enforced server-side.
export const adminSupportService = {
  async list(filters) {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v != null && v !== 'ALL'));
    return (await apiClient.get(`${base}/tickets`, { params })).data;
  },
  async detail(id) {
    return (await apiClient.get(`${base}/tickets/${enc(id)}`)).data;
  },
  async reply(id, body, clientRequestId) {
    return (await apiClient.post(`${base}/tickets/${enc(id)}/messages`, { body, clientRequestId })).data;
  },
  async updateStatus(id, { status, note, expectedVersion }) {
    return (await apiClient.patch(`${base}/tickets/${enc(id)}/status`, { status, note: note || undefined, expectedVersion })).data;
  },
  async assign(id, { adminId, expectedVersion }) {
    return (await apiClient.patch(`${base}/tickets/${enc(id)}/assign`, { adminId, expectedVersion })).data;
  },
  async assignees() {
    return (await apiClient.get(`${base}/assignees`)).data;
  },
};

export const errorMessage = (err, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') => {
  const data = err?.response?.data;
  const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
  return message || err?.friendlyMessage || err?.message || fallback;
};
