import { apiClient } from '../../../services/api/apiClient';

export const feedbackApi = {
  async create({ category, title, content }) {
    const res = await apiClient.post('/feedback', { category, title, content });
    return res?.data || res;
  },

  async listMine() {
    const res = await apiClient.get('/feedback/my');
    const items = res?.data || res;
    return Array.isArray(items) ? items : [];
  },
};
