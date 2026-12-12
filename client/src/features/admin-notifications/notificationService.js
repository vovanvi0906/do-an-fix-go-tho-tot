import apiClient from '../../services/api/client';
const root = '/admin/notifications';
export const notificationService = {
  list: async params => (await apiClient.get(root, { params })).data.data,
  read: async id => (await apiClient.patch(`${root}/${id}/read`)).data,
  seen: async (throughSequence, section) => (await apiClient.post(`${root}/seen`, { throughSequence, ...(section ? { section } : {}) })).data,
};
