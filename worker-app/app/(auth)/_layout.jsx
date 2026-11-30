import { useAppTheme } from '../../src/theme';
import React from 'react';
import { Stack } from 'expo-router';

export default function AuthLayout() {
  const { colors: C } = useAppTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: C.paper },
        headerTintColor: C.ink,
        contentStyle: { backgroundColor: C.bg },
        headerBackTitle: 'Quay lại',
      }}
    >
      <Stack.Screen name="login" options={{ headerShown: false, title: 'Đăng nhập' }} />
      <Stack.Screen name="login-worker" options={{ headerShown: false, title: 'Đăng nhập Thợ' }} />
      <Stack.Screen name="register" options={{ headerShown: false, title: 'Đăng ký tài khoản' }} />
      <Stack.Screen name="register-worker" options={{ title: 'Đăng ký Thợ' }} />
      <Stack.Screen name="forgot-password" options={{ title: 'Quên mật khẩu' }} />
    </Stack>
  );
}
