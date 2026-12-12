import apiClient from '../../../services/api/client';

export const workersAdminService = {
  async getWorkers({ approvalStatus, isOnline, search, page = 1, limit = 10 } = {}) {
    const params = { page, limit };
    if (approvalStatus && approvalStatus !== 'ALL') params.approvalStatus = approvalStatus;
    if (isOnline !== undefined && isOnline !== 'ALL' && isOnline !== '') params.isOnline = isOnline;
    if (search && search.trim()) params.search = search.trim();

    const response = await apiClient.get('/admin/workers', { params });
    return response.data || response;
  },

  async getDirectoryDetail(id) {
    const res = await apiClient.get(`/admin/directory/workers/${id}`);
    return res.data?.data ?? res.data;
  },

  async approveWorker(id) {
    try {
      const res = await apiClient.patch(`/admin/workers/${id}/approve`);
      return res.data || res;
    } catch {
      const res = await apiClient.post(`/admin/workers/${id}/approve`);
      return res.data || res;
    }
  },

  async rejectWorker(id, reason = '') {
    try {
      const res = await apiClient.patch(`/admin/workers/${id}/reject`, { reason });
      return res.data || res;
    } catch {
      const res = await apiClient.post(`/admin/workers/${id}/reject`, { reason });
      return res.data || res;
    }
  },

  async deleteWorker(id) {
    const res = await apiClient.delete(`/admin/workers/${id}`);
    return res.data || res;
  },
};

export default workersAdminService;
