import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { useAppTheme } from '../../../theme';
import { componentSize, iconSize, radius, spacing, typography } from '../../../theme/tokens';

export function CustomerLoginForm({ identifier, password, showPassword, onTogglePassword,
  onIdentifierChange, onPasswordChange, identifierError, passwordError, errorMessage,
  isLoading, isGoogleLoading, onLogin, onGoogleLogin, onForgotPassword, onRegister }) {
  const { colors: C } = useAppTheme();
  return <View nativeID="customer-login-form" style={{ width: '100%', maxWidth: 400, backgroundColor: C.surface,
    borderRadius: radius.card, borderWidth: componentSize.border, borderColor: C.border, padding: spacing.lg, gap: spacing.lg }}>
    <Text accessibilityRole="header" style={{ ...typography.title, color: C.text }}>Đăng nhập</Text>
    <Text style={{ ...typography.body, color: C.textSecondary }}>Chào mừng bạn trở lại FixGo.</Text>
    <Input nativeID="customer-login-identifier" label="Số điện thoại hoặc email" value={identifier}
      onChangeText={onIdentifierChange} autoCapitalize="none" keyboardType="email-address"
      autoComplete="username" editable={!isLoading} error={identifierError ? 'Nhập số điện thoại hoặc email.' : undefined} />
    <View nativeID="customer-login-password-row" style={{ gap: spacing.xs }}>
      <Input nativeID="customer-login-password" label="Mật khẩu" value={password} onChangeText={onPasswordChange}
        secureTextEntry={!showPassword} autoComplete="current-password" editable={!isLoading}
        error={passwordError ? 'Kiểm tra lại mật khẩu.' : undefined} />
      <Pressable nativeID="customer-login-toggle-password" accessibilityRole="button"
        accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onPress={onTogglePassword}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: componentSize.touch }}>
        <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={iconSize.medium} color={C.brand} />
        <Text style={{ ...typography.label, color: C.brand }}>{showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</Text>
      </Pressable>
    </View>
    {errorMessage ? <Text nativeID="customer-login-error" accessibilityRole="alert" style={{ ...typography.body, color: C.danger }}>{errorMessage}</Text> : null}
    <Button nativeID="customer-login-submit" onPress={onLogin} loading={isLoading}>Đăng nhập</Button>
    <Button nativeID="customer-login-google" secondary onPress={onGoogleLogin} loading={isGoogleLoading} disabled={isLoading}>Đăng nhập với Google</Button>
    <Pressable nativeID="customer-login-forgot" accessibilityRole="button" onPress={onForgotPassword} style={{ minHeight: componentSize.touch, justifyContent: 'center' }}>
      <Text style={{ ...typography.label, color: C.brand, textAlign: 'center' }}>Quên mật khẩu?</Text>
    </Pressable>
    <Button nativeID="customer-login-register" variant="tertiary" onPress={onRegister}>Đăng ký tài khoản</Button>
  </View>;
}
