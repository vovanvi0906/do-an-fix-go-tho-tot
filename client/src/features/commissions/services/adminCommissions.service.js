import { apiClient } from '../../../services/api/client';

function buildParams(filters = {}) {
  const params = {};
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'ALL') {
      params[key] = val;
    }
  });
  return params;
}

export const adminCommissionsService = {
  updatePolicy: async (body) => {
    const res = await apiClient.patch('/admin/commissions/policy', body);
    return res.data?.data ?? res.data;
  },
  getSummary: async (filters) => {
    const res = await apiClient.get('/admin/commissions/summary', { params: buildParams(filters) });
    return res.data?.data ?? res.data;
  },
  getList: async (filters) => {
    const res = await apiClient.get('/admin/commissions', { params: buildParams(filters) });
    return res.data;
  },
  getAnalytics: async (filters) => {
    const res = await apiClient.get('/admin/commissions/analytics', { params: buildParams(filters) });
    return res.data?.data ?? res.data;
  },
  exportCsv: async (filters) => {
    const res = await apiClient.get('/admin/commissions/export', { params: buildParams(filters) });
    return res.data?.data ?? res.data;
  },
  getCategories: async () => {
    const res = await apiClient.get('/admin/service-categories');
    return Array.isArray(res.data) ? res.data : res.data?.data || [];
  },
};

export default adminCommissionsService;
