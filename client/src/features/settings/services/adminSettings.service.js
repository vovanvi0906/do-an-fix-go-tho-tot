import apiClient from '../../../services/api/client';

export const adminSettingsService = {
  async getSettings() {
    const response = await apiClient.get('/admin/settings');
    return response.data?.data ?? response.data ?? response;
  },

  async updateSettings(settingsData) {
    const response = await apiClient.patch('/admin/settings', settingsData);
    return response.data?.data ?? response.data ?? response;
  },
};

export default adminSettingsService;
