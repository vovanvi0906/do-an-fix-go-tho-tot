import React from 'react';
import { useRouter } from 'expo-router';
import { useWorkerServiceNotifications } from '../hooks/useWorkerServiceNotifications';
import { ServiceReviewNotificationModal } from './ServiceReviewNotificationModal';

export function WorkerServiceNotificationListener({ userId }) {
  const router = useRouter();
  const { notification, dismiss, clear } = useWorkerServiceNotifications(userId);
  return <ServiceReviewNotificationModal notification={notification} onClose={dismiss} onViewServices={() => {
    clear();
    router.push('/(worker)/services');
  }} />;
}
