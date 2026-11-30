import { useSupportNotificationListener } from '../hooks/useSupportNotificationListener';

export function SupportNotificationListener({ userId }) {
  useSupportNotificationListener(userId);
  return null;
}
