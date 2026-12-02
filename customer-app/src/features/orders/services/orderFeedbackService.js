import { apiClient } from '../../../services/api/apiClient';

export const orderFeedbackService = {
  create(payload) {
    return apiClient.post('/support/tickets', payload);
  },
};
