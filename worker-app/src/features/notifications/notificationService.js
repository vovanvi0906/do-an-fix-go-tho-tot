import { apiClient } from '../../services/api/apiClient';
const root = '/workers/me/notifications';
const unwrap = (response) => response?.data || response;
export const notificationService = {
  async list(params, signal) {
    return unwrap(await apiClient.get(root, { params, signal }));
  },
  async read(id) {
    return unwrap(
      await apiClient.patch(`${root}/${encodeURIComponent(id)}/read`),
    );
  },
  async readAll() {
    return unwrap(await apiClient.patch(`${root}/read-all`));
  },
};
export function notificationDestination(item) {
  if (item.target === 'ORDER' && item.targetId)
    return `/(worker)/job/${encodeURIComponent(item.targetId)}`;
  if (item.target === 'SUPPORT' && item.targetId)
    return `/(worker)/support/${encodeURIComponent(item.targetId)}`;
  return (
    {
      AVAILABLE_JOBS: '/(worker)/(tabs)/jobs',
      PROFILE: '/(worker)/(tabs)/profile',
      FACE: '/(worker)/verification/face',
      SERVICES: '/(worker)/services',
      BANK: '/(worker)/bank-account',
      WALLET: '/(worker)/wallet',
      SUPPORT: '/(worker)/support',
    }[item.target] || '/(worker)/(tabs)/notifications'
  );
}
