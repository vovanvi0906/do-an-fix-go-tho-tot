import { apiClient } from '../../services/api/client';
export const voucherService = {
  list: async params => (await apiClient.get('/admin/vouchers', { params })).data.data,
  save: async (id, body) => (await (id ? apiClient.patch(`/admin/vouchers/${id}`, body) : apiClient.post('/admin/vouchers', body))).data.data,
  activate: async (id, isActive) => (await apiClient.patch(`/admin/vouchers/${id}/active`, { isActive })).data.data,
  categories: async () => { const res = await apiClient.get('/admin/service-categories'); return res.data.data || res.data; },
};
