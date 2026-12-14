import "../src/features/travel/travelTracking";
import '../src/features/availability/backgroundAvailability';
import 'react-native-get-random-values';
import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { AuthProvider } from '../src/features/auth';
import { GlobalErrorBoundary } from '../src/components/GlobalErrorBoundary';
import { AppThemeProvider, useAppTheme } from '../src/theme';
import { ThemeProvider as NavigationThemeProvider, DarkTheme, DefaultTheme,
} from '@react-navigation/native';
import { initRemoteLogger, setLogRoute } from '../src/utils/remoteLogger';
import AppAlertHost from '../src/components/feedback/AppAlertHost';

// Keep diagnostics in Metro/remote logging without covering the worker UI.
if (__DEV__) LogBox.ignoreAllLogs();

// Hoàn tất và dọn dẹp phiên đăng nhập WebBrowser ngay tại file root của app
WebBrowser.maybeCompleteAuthSession();

// Kích hoạt hệ thống lắng nghe crash toàn cầu ngay từ lúc khởi động app
initRemoteLogger();

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <ThemedRootLayout />
    </AppThemeProvider>
  );
}

function ThemedRootLayout() {
  const { colors: C, isDark } = useAppTheme();
  const navigationTheme = React.useMemo(() => ({
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: { ...(isDark ? DarkTheme.colors : DefaultTheme.colors), primary: C.green, background: C.bg, card: C.paper, text: C.ink, border: C.line, notification: C.error,
      },
  }), [C, isDark],
  );
  const pathname = usePathname();
  useEffect(() => { setLogRoute(pathname); }, [pathname]);
  return (
    <GlobalErrorBoundary>
      <NavigationThemeProvider value={navigationTheme}>
        <AuthProvider>
          <StatusBar style={isDark ? "light" : "dark"} backgroundColor={C.bg} />
          <Stack
          screenOptions={{
            headerShown: false,
            statusBarStyle: isDark ? "light" : "dark",
            statusBarColor: C.bg,
            headerStyle: { backgroundColor: C.paper },
            headerTintColor: C.ink,
            contentStyle: { backgroundColor: C.bg },
            headerTitleStyle: { fontWeight: 'bold' },
          }}
        >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(worker)" options={{ headerShown: false }} />
            <Stack.Screen name="common/settings" options={{ presentation: 'modal', headerShown: false, title: 'Cài đặt',
              }} />
            <Stack.Screen name="common/help" options={{ presentation: 'modal', headerShown: true, title: 'Trợ giúp & Hỗ trợ',
              }} />
          </Stack>
          <AppAlertHost />
        </AuthProvider>
      </NavigationThemeProvider>
    </GlobalErrorBoundary>
  );
}
