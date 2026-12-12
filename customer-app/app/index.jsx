import React, { useState, useEffect } from 'react';
import {
  View, Image,
  KeyboardAvoidingView, Platform, ScrollView, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { useAuth } from '../src/features/auth';
import { useGoogleAuth } from '../src/hooks';
import { createLoginStyles } from '../src/features/auth/components/customerLogin.styles';
import { useAppTheme } from '../src/theme';
import { CustomerLoginForm } from '../src/features/auth/components/CustomerLoginForm';

export default function FixGoLoginScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const styles = createLoginStyles(colors);
  const { login, isAuthenticated, user, isCheckingSession } = useAuth();
  const { signInWithGoogle, isGoogleLoading } = useGoogleAuth();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [identifierError, setIdentifierError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);

  useEffect(() => {
    if (!isCheckingSession && isAuthenticated && user?.role === 'CUSTOMER') {
      router.replace('/(user)/(tabs)');
    }
  }, [isCheckingSession, isAuthenticated, user, router]);

  const handleLogin = async () => {
    if (isLoading) return;
    setErrorMessage('');
    const idVal = identifier.trim();
    setIdentifierError(!idVal);
    setPasswordError(!password);
    if (!idVal || !password) {
      setErrorMessage('Vui lòng điền đầy đủ tài khoản và mật khẩu!');
      return;
    }
    try {
      setIsLoading(true);
      const res = await login(idVal, password);
      if ((res?.user?.role || res?.data?.user?.role || '').toUpperCase() === 'CUSTOMER') {
        router.replace('/(user)/(tabs)');
      }
    } catch (error) {
      setErrorMessage(error.message || 'Đăng nhập không thành công.');
      setPasswordError(true);
    } finally {
      setIsLoading(false);
    }
  };

  if (isCheckingSession || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.launchScreen}>
        <StatusBar style={isDark ? 'light' : 'dark'} /><Image accessibilityLabel="FixGo" source={require('../assets/Biểu trưng FixGo sửa chữa gia đình.png')} style={styles.logo} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Image accessibilityLabel="FixGo" source={require('../assets/Biểu trưng FixGo sửa chữa gia đình.png')} style={styles.logo} />
            <CustomerLoginForm identifier={identifier} password={password} showPassword={showPassword}
              identifierError={identifierError} passwordError={passwordError} errorMessage={errorMessage}
              onIdentifierChange={t => { setIdentifier(t); setIdentifierError(false); setErrorMessage(''); }}
              onPasswordChange={t => { setPassword(t); setPasswordError(false); setErrorMessage(''); }}
              onTogglePassword={() => setShowPassword(!showPassword)} isLoading={isLoading} isGoogleLoading={isGoogleLoading}
              onLogin={handleLogin} onGoogleLogin={signInWithGoogle}
              onForgotPassword={() => router.push('/(auth)/forgot-password')}
              onRegister={() => router.push('/(auth)/register-customer')} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
