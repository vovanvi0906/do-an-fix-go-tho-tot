import { apiClient } from '../../../services/api/client';

function buildParams(filters = {}) {
  const params = {};
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'ALL') params[k] = v;
  });
  return params;
}

export const adminDisputesService = {
  getSummary: async () => {
    const res = await apiClient.get('/admin/disputes/summary');
    return res.data?.data ?? res.data;
  },
  getList: async (filters) => {
    const res = await apiClient.get('/admin/disputes', { params: buildParams(filters) });
    return res.data;
  },
  getDetail: async (id) => {
    const res = await apiClient.get(`/admin/disputes/${id}`);
    return res.data?.data ?? res.data;
  },
  createFromOrder: async (orderId) => {
    const res = await apiClient.post(`/admin/disputes/from-order/${orderId}`);
    return res.data?.data ?? res.data;
  },
  updateWorkflow: async (id, payload) => {
    const res = await apiClient.patch(`/admin/disputes/${id}/workflow`, payload);
    return res.data?.data ?? res.data;
  },
  addMessage: async (id, message) => {
    const res = await apiClient.post(`/admin/disputes/${id}/messages`, { message });
    return res.data?.data ?? res.data;
  },
};

export default adminDisputesService;
