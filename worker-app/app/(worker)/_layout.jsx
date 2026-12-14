import { WorkerTravelLifecycle } from "../../src/features/travel/WorkerTravelLifecycle";
import React from 'react';
import { useAppTheme } from '../../src/theme';
import { WorkerBackgroundAvailability } from '../../src/features/availability/WorkerBackgroundAvailability';
import { FaceLoginPrompt } from '../../src/features/face-verification/components/FaceLoginPrompt';
import { Stack, Redirect } from 'expo-router';
import { SupportNotificationListener } from '../../src/features/support';
import { WorkerNotificationsProvider } from '../../src/features/notifications/WorkerNotificationsContext';
import { WorkerNotificationBanner } from '../../src/features/notifications/WorkerNotificationBanner';

import { useAuth } from '../../src/features/auth';

export default function WorkerLayout() {
  const { colors: C, isDark } = useAppTheme();
  const { isLoading, isAuthenticated, user, refreshProfile } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated || user?.role?.toUpperCase() !== 'WORKER') {
    return <Redirect href="/(auth)/login-worker" />;
  }
  return (
    <WorkerNotificationsProvider
      key={`worker-inbox:${user.id}`}
      userId={user.id}
      refreshProfile={refreshProfile}
    >
      <Stack
        key={`worker-stack:${user.id}`}
        screenOptions={{ headerShown: false, statusBarStyle: isDark ? "light" : "dark", statusBarColor: C.bg,
        }}
      >
        <Stack.Screen name="wallet" options={{ headerShown: false }} />
        <Stack.Screen name="bank-account" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="job/[id]"
          options={{ headerShown: true, title: 'Chi tiết việc làm' }}
        />
        <Stack.Screen
          name="verification/face"
          options={{ headerShown: true, title: 'Xác thực khuôn mặt AI' }}
        />
      </Stack>
      <FaceLoginPrompt key={`face-login-prompt:${user.id}`} />
      <SupportNotificationListener
        key={`support-listener:${user.id}`}
        userId={user.id}
      />
      <WorkerBackgroundAvailability
        key={`background-availability:${user.id}`}
        userId={user.id}
      />
      <WorkerTravelLifecycle userId={user.id} />
      <WorkerNotificationBanner />
    </WorkerNotificationsProvider>
  );
}
