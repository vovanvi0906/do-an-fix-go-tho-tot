import apiClient from '../../../services/api/client';

function buildParams(query = {}) {
  if (typeof query === 'string') return { timeRange: query };
  const params = {};
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params[k] = v;
  });
  return params;
}

export const analyticsService = {
  async getOverview(query = 'month') {
    const res = await apiClient.get('/admin/analytics/overview', { params: buildParams(query) });
    return res.data?.data ?? res.data;
  },

  async getRevenue(query = 'month') {
    const res = await apiClient.get('/admin/analytics/revenue', { params: buildParams(query) });
    return res.data?.data ?? res.data;
  },

  async getServicesDistribution(query = 'month') {
    const res = await apiClient.get('/admin/analytics/services-distribution', { params: buildParams(query) });
    return res.data?.data ?? res.data;
  },

  async getTopWorkers() {
    const res = await apiClient.get('/admin/analytics/top-workers');
    return res.data?.data ?? res.data;
  },

  async exportReport(query = 'month') {
    const res = await apiClient.get('/admin/analytics/export', { params: buildParams(query) });
    const data = res.data?.data ?? res.data;
    const blob = new Blob([`\uFEFF${data.content || ''}`], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', data.fileName || `FixGo_Bao_Cao_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return true;
  },
};

export default analyticsService;
