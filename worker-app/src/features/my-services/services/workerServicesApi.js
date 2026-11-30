import { apiClient } from '../../../services/api/apiClient';

// Worker identity comes from the session token; no workerId is ever sent.
export const workerServicesApi = {
  listMine: () => apiClient.get('/workers/me/services'),
  catalog: () => apiClient.get('/workers/me/service-catalog'),
  request: (serviceIds) => apiClient.post('/workers/me/service-requests', { serviceIds }),
  events: (page = 1) => apiClient.get('/workers/me/service-events', { params: { page } }),
  setAvailability: (id, isAvailable) =>
    apiClient.patch(`/workers/me/services/${encodeURIComponent(id)}/availability`, { isAvailable }),
};
