import { useWorkerServiceNotifications } from '../hooks/useWorkerServiceNotifications';

export function WorkerServiceNotificationListener({ userId }) {
  useWorkerServiceNotifications(userId);
  return null;
}
