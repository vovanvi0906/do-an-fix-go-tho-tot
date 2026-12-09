import { useAppTheme } from '../../src/theme';
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, Link } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useAuth } from '../../src/features/auth';

export default function WorkerLoginScreen() {
  const { colors: C, isDark } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const router = useRouter();
  const {
    login,
    isLoading: isCheckingSession,
    isAuthenticated,
    user,
  } = useAuth();

  // ─── Font loading (Inter) ───────────────────────────────────────────────────
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  // ─── Form State ─────────────────────────────────────────────────────────────
  const passwordInput = useRef(null);
  const identifierInput = useRef(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Per-field focus & error state
  const [isIdentifierFocused, setIsIdentifierFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [identifierError, setIdentifierError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);

  // ─── Auto-redirect nếu đã đăng nhập vai trò WORKER ─────────────────────────
  useEffect(() => {
    if (!isCheckingSession && isAuthenticated && user) {
      const role = (user.role || '').toUpperCase();
      console.log(
        '🔄 [FixGo Worker] Phiên đăng nhập thợ còn hiệu lực, role:',
        role,
      );
      if (role === 'WORKER') {
        router.replace('/(worker)/(tabs)');
      }
    }
  }, [isCheckingSession, isAuthenticated, user]);

  // ─── Validation & Login Handler ─────────────────────────────────────────────
  const loginLock = useRef(false);
  const handleLogin = async () => {
    if (loginLock.current) return;

    setErrorMessage('');
    setIdentifierError(false);
    setPasswordError(false);

    // Client-side validation
    if (!identifier.trim() && !password) {
      const msg = 'Vui lòng điền thông tin đăng nhập Thợ';
      console.warn('⚠️ [FixGo Worker Validation]:', msg);
      setIdentifierError(true);
      setPasswordError(true);
      setErrorMessage(msg);
      identifierInput.current?.focus();
      return;
    }
    if (!identifier.trim()) {
      const msg = 'Vui lòng nhập Số điện thoại hoặc email đối tác';
      console.warn('⚠️ [FixGo Worker Validation]:', msg);
      setIdentifierError(true);
      setErrorMessage(msg);
      identifierInput.current?.focus();
      return;
    }
    if (!password) {
      const msg = 'Vui lòng nhập Mật khẩu';
      console.warn('⚠️ [FixGo Worker Validation]:', msg);
      setPasswordError(true);
      setErrorMessage(msg);
      passwordInput.current?.focus();
      return;
    }

    loginLock.current = true;
    try {
      setIsLoading(true);

      // Gọi API đăng nhập (/api/auth/login)
      await login(identifier.trim(), password);

      router.replace('/(worker)/(tabs)');
    } catch (error) {
      console.error('❌ [FixGo Worker Login Error]:', error);
      const msg =
        error.message ||
        'Đăng nhập không thành công. Vui lòng kiểm tra lại tài khoản hoặc mật khẩu Thợ!';

      const lowerMsg = msg.toLowerCase();
      if (
        lowerMsg.includes('mật khẩu') &&
        !lowerMsg.includes('email') &&
        !lowerMsg.includes('điện thoại')
      ) {
        setPasswordError(true);
      } else if (
        (lowerMsg.includes('email') ||
          lowerMsg.includes('điện thoại') ||
          lowerMsg.includes('tồn tại')) &&
        !lowerMsg.includes('mật khẩu')
      ) {
        setIdentifierError(true);
      } else {
        setIdentifierError(true);
        setPasswordError(true);
      }

      setErrorMessage(msg);
    } finally {
      loginLock.current = false;
      setIsLoading(false);
    }
  };

  if (isCheckingSession || !fontsLoaded) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View
          accessibilityLabel="Đang chuẩn bị đăng nhập"
          accessibilityRole="progressbar"
          style={styles.loadingContent}
        >
          <View style={styles.skeletonLogo} />
          <View style={styles.skeletonTitle} />
          <View style={styles.skeletonField} />
          <View style={styles.skeletonField} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      nativeID="worker-login-screen-container"
      style={styles.container}
      edges={['top', 'bottom']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          nativeID="worker-login-scroll"
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.page}>
            <View nativeID="worker-login-nav-bar" style={styles.headerNav}>
              <View style={styles.brand}>
                <View style={styles.brandMark}>
                  <MaterialCommunityIcons
                    name="tools"
                    size={23}
                    color={C.onPrimary}
                  />
                </View>
                <View>
                  <Text style={styles.brandName}>FIXGO</Text>
                  <Text style={styles.brandCaption}>
                    Cùng thợ làm nên uy tín
                  </Text>
                </View>
              </View>
              <View style={styles.badgeContainer}>
                <View style={styles.badgeDot} />
                <Text style={styles.badgeText}>KÊNH ĐỐI TÁC</Text>
              </View>
            </View>

            <View nativeID="worker-login-header" style={styles.headerSection}>
              <LinearGradient colors={[C.mint, C.bg]} style={styles.heroIcon}>
                <MaterialCommunityIcons
                  name="toolbox-outline"
                  size={34}
                  color={C.green}
                />
              </LinearGradient>
              <Text style={styles.eyebrow}>CHÀO MỪNG BẠN TRỞ LẠI</Text>
              <Text accessibilityRole="header" style={styles.mainTitle}>
                Đăng nhập Thợ
              </Text>
              <Text style={styles.subTitle}>
                Sẵn sàng cho công việc hôm nay?{'\n'}Đăng nhập để nhận đơn và
                quản lý lịch làm việc.
              </Text>
            </View>

            <View
              nativeID="worker-login-form-container"
              style={styles.formContainer}
            >
              <View style={styles.formHeading}>
                <Text style={styles.formTitle}>Tài khoản đối tác</Text>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={19}
                  color={C.green}
                />
              </View>
              <Text style={styles.inputLabel}>Số điện thoại hoặc Email</Text>
              <View
                style={[
                  styles.inputWrapper,
                  isIdentifierFocused && styles.inputWrapperFocused,
                  identifierError && styles.inputWrapperError,
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={
                    identifierError
                      ? C.error
                      : isIdentifierFocused
                        ? C.green
                        : C.muted
                  }
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={identifierInput}
                  nativeID="input-worker-login-identifier"
                  accessibilityLabel="Số điện thoại hoặc Email"
                  style={styles.textInput}
                  placeholder="Nhập số điện thoại hoặc email đối tác"
                  placeholderTextColor={C.muted}
                  value={identifier}
                  onChangeText={(value) => {
                    setIdentifier(value);
                    setIdentifierError(false);
                    setErrorMessage('');
                  }}
                  onFocus={() => setIsIdentifierFocused(true)}
                  onBlur={() => setIsIdentifierFocused(false)}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                  autoComplete="username"
                  textContentType="username"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onSubmitEditing={() => passwordInput.current?.focus()}
                  editable={!isLoading}
                />
              </View>

              <Text style={styles.inputLabel}>Mật khẩu</Text>
              <View
                style={[
                  styles.inputWrapper,
                  isPasswordFocused && styles.inputWrapperFocused,
                  passwordError && styles.inputWrapperError,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={
                    passwordError
                      ? C.error
                      : isPasswordFocused
                        ? C.green
                        : C.muted
                  }
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={passwordInput}
                  nativeID="input-worker-login-password"
                  accessibilityLabel="Mật khẩu"
                  style={styles.textInput}
                  placeholder="Nhập mật khẩu của bạn"
                  placeholderTextColor={C.muted}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    setPasswordError(false);
                    setErrorMessage('');
                  }}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={handleLogin}
                  editable={!isLoading}
                />
                <TouchableOpacity
                  nativeID="btn-toggle-show-worker-password"
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'
                  }
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword((value) => !value)}
                  disabled={isLoading}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={21}
                    color={C.muted}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.forgotRow}>
                <Link href="/(auth)/forgot-password" asChild>
                  <TouchableOpacity
                    nativeID="btn-worker-forgot-password"
                    accessibilityRole="link"
                    activeOpacity={0.7}
                    disabled={isLoading}
                    style={styles.textLinkTarget}
                  >
                    <Text style={styles.forgotText}>Quên mật khẩu?</Text>
                  </TouchableOpacity>
                </Link>
              </View>

              {errorMessage ? (
                <View
                  nativeID="worker-login-error-container"
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={styles.errorContainer}
                >
                  <Ionicons
                    name="alert-circle-outline"
                    size={20}
                    color={C.error}
                  />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                nativeID="btn-submit-worker-login"
                accessibilityRole="button"
                accessibilityState={{ disabled: isLoading, busy: isLoading }}
                style={[styles.loginBtn, isLoading && styles.loginBtnBusy]}
                onPress={handleLogin}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                <Text style={styles.loginBtnText}>
                  {isLoading ? 'Đang đăng nhập…' : 'Đăng nhập'}
                </Text>
                {!isLoading && (
                  <Ionicons
                    name="arrow-forward"
                    size={20}
                    color={C.onPrimary}
                  />
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Chưa có tài khoản đối tác?</Text>
              <Link href="/(auth)/register-worker" asChild>
                <TouchableOpacity
                  nativeID="btn-open-register-worker"
                  accessibilityRole="link"
                  style={styles.textLinkTarget}
                  disabled={isLoading}
                  activeOpacity={0.7}
                >
                  <Text style={styles.footerLink}>Đăng ký ngay</Text>
                </TouchableOpacity>
              </Link>
            </View>
            <View style={styles.trustNote}>
              <Ionicons name="lock-closed-outline" size={13} color={C.muted} />
              <Text style={styles.trustText}>
                Tài khoản riêng cho đối tác thợ FIXGO
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (C) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    flex1: { flex: 1 },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 24,
    },
    page: { width: '100%', maxWidth: 460, alignSelf: 'center', flexGrow: 1 },
    headerNav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      flexWrap: 'wrap',
    },
    brand: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    brandMark: {
      width: 42,
      height: 42,
      backgroundColor: C.primary,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandName: {
      fontFamily: 'Inter_700Bold',
      fontSize: 20,
      color: C.ink,
      letterSpacing: 1,
    },
    brandCaption: {
      fontFamily: 'Inter_400Regular',
      fontSize: 10,
      color: C.muted,
      marginTop: 2,
    },
    badgeContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderWidth: 1,
      borderColor: C.line,
      backgroundColor: C.paper,
      borderRadius: 20,
      paddingHorizontal: 9,
      paddingVertical: 7,
    },
    badgeDot: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: C.green,
    },
    badgeText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 9,
      color: C.green,
      letterSpacing: 0.5,
    },
    headerSection: { alignItems: 'center', paddingTop: 26, paddingBottom: 24 },
    heroIcon: {
      width: 72,
      height: 72,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
      borderWidth: 1,
      borderColor: C.line,
    },
    eyebrow: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 10,
      letterSpacing: 1.5,
      color: C.green,
      marginBottom: 8,
    },
    mainTitle: {
      fontFamily: 'Inter_700Bold',
      fontSize: 29,
      letterSpacing: -0.8,
      color: C.ink,
      textAlign: 'center',
      marginBottom: 10,
    },
    subTitle: {
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      lineHeight: 20,
      color: C.muted,
      textAlign: 'center',
    },
    formContainer: {
      width: '100%',
      backgroundColor: C.paper,
      borderWidth: 1,
      borderColor: C.line,
      borderRadius: 24,
      padding: 20,
      shadowColor: C.shadow,
      shadowOpacity: 0.04,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 8 },
      elevation: 2,
    },
    formHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 22,
    },
    formTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.ink },
    inputLabel: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: C.ink,
      marginBottom: 9,
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: C.input,
      borderRadius: 13,
      paddingLeft: 13,
      paddingRight: 4,
      minHeight: 54,
      marginBottom: 18,
      borderWidth: 1,
      borderColor: C.line,
    },
    inputWrapperFocused: { borderColor: C.green, backgroundColor: C.paper },
    inputWrapperError: { borderColor: C.error, backgroundColor: C.errorBg },
    inputIcon: { marginRight: 10 },
    textInput: {
      flex: 1,
      minWidth: 0,
      minHeight: 52,
      paddingVertical: 12,
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      color: C.ink,
      ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
    },
    eyeBtn: {
      minWidth: 44,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    forgotRow: { alignItems: 'flex-end', marginTop: -12, marginBottom: 8 },
    textLinkTarget: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 3,
    },
    forgotText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: C.green,
    },
    loginBtn: {
      backgroundColor: C.primary,
      borderRadius: 14,
      minHeight: 54,
      flexDirection: 'row',
      gap: 12,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    loginBtnBusy: { opacity: 0.65 },
    loginBtnText: {
      fontFamily: 'Inter_700Bold',
      fontSize: 15,
      color: C.onPrimary,
    },
    errorContainer: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: C.errorBg,
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
    },
    errorText: {
      flex: 1,
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      lineHeight: 19,
      color: C.error,
    },
    footerRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      columnGap: 5,
      paddingTop: 16,
    },
    footerText: {
      fontFamily: 'Inter_400Regular',
      fontSize: 12,
      color: C.muted,
    },
    footerLink: { fontFamily: 'Inter_700Bold', fontSize: 12, color: C.green },
    trustNote: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingTop: 10,
    },
    trustText: { fontFamily: 'Inter_400Regular', fontSize: 10, color: C.muted },
    loadingScreen: {
      flex: 1,
      backgroundColor: C.bg,
      justifyContent: 'center',
      padding: 28,
    },
    loadingContent: {
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
      gap: 20,
    },
    skeletonLogo: {
      width: 72,
      height: 72,
      borderRadius: 24,
      backgroundColor: C.input,
      alignSelf: 'center',
    },
    skeletonTitle: {
      height: 28,
      width: '65%',
      borderRadius: 8,
      backgroundColor: C.input,
      alignSelf: 'center',
      marginBottom: 12,
    },
    skeletonField: { height: 56, borderRadius: 14, backgroundColor: C.input },
  });
