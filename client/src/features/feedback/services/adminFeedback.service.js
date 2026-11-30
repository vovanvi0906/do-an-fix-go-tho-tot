import apiClient from '../../../services/api/client';

const base = '/admin/feedback';

export const adminFeedbackService = {
  async list(filters = {}) {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '' && v != null && v !== 'ALL')
    );
    return (await apiClient.get(base, { params })).data;
  },

  async detail(id) {
    return (await apiClient.get(`${base}/${encodeURIComponent(id)}`)).data;
  },

  async markRead(id) {
    return (await apiClient.patch(`${base}/${encodeURIComponent(id)}/read`)).data;
  },

  async reply(id, reply) {
    return (await apiClient.post(`${base}/${encodeURIComponent(id)}/reply`, { reply })).data;
  },
};
