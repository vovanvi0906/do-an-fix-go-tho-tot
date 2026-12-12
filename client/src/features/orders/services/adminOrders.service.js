import apiClient from '../../../services/api/client';

export const adminOrdersService = {
  async getOrders({ status, categoryId, paymentMethod, dateFrom, dateTo, search, page = 1, limit = 12 } = {}) {
    const params = { page, limit };
    if (status && status !== 'ALL') params.status = status;
    if (categoryId && categoryId !== 'ALL') params.categoryId = categoryId;
    if (paymentMethod && paymentMethod !== 'ALL') params.paymentMethod = paymentMethod;
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    if (search && search.trim()) params.search = search.trim();

    const response = await apiClient.get('/admin/orders', { params });
    return response.data || response;
  },

  async getOrderById(id) {
    const res = await apiClient.get(`/admin/orders/${id}`);
    return res.data || res;
  },

  async updateOrderStatus(id, status, note = '') {
    const res = await apiClient.patch(`/admin/orders/${id}/status`, { status, note });
    return res.data || res;
  },

  async cancelOrder(id, reason = '') {
    const res = await apiClient.patch(`/admin/orders/${id}/cancel`, { reason });
    return res.data || res;
  },
};

export default adminOrdersService;
