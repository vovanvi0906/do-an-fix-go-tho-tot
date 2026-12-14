import '../src/utils/disableDebugLogs';
import 'react-native-get-random-values';
import React, { useEffect, useMemo } from 'react';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider as NavigationThemeProvider, DarkTheme, DefaultTheme } from '@react-navigation/native';
import * as WebBrowser from 'expo-web-browser';
import { AuthProvider } from '../src/features/auth';
import { GlobalErrorBoundary } from '../src/components/GlobalErrorBoundary';
import { AppThemeProvider, useAppTheme } from '../src/theme';
import { initRemoteLogger, setLogRoute } from '../src/utils/remoteLogger';
import AppAlertHost from '../src/components/feedback/AppAlertHost';

WebBrowser.maybeCompleteAuthSession();
initRemoteLogger();

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <ThemedRootLayout />
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

function ThemedRootLayout() {
  const { colors, isDark } = useAppTheme();
  const pathname = usePathname();

  useEffect(() => {
    setLogRoute(pathname);
  }, [pathname]);

  const navTheme = useMemo(() => ({
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.primary,
      background: colors.canvas,
      card: colors.surface,
      text: colors.textDark,
      border: colors.border,
      notification: colors.danger,
    },
  }), [colors, isDark]);

  return (
    <GlobalErrorBoundary>
      <NavigationThemeProvider value={navTheme}>
        <AuthProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.textDark,
              contentStyle: { backgroundColor: colors.canvas },
              headerTitleStyle: { fontWeight: 'bold' },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(user)" options={{ headerShown: false }} />
            <Stack.Screen name="(worker)" options={{ headerShown: false }} />
            <Stack.Screen name="common/settings" options={{ presentation: 'modal', headerShown: false, title: 'Cài đặt' }} />
            <Stack.Screen name="common/help" options={{ presentation: 'modal', headerShown: false, title: 'Đóng góp ý kiến & Hỗ trợ' }} />
          </Stack>
          <AppAlertHost />
        </AuthProvider>
      </NavigationThemeProvider>
    </GlobalErrorBoundary>
  );
}
