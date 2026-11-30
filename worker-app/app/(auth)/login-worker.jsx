import { useAppTheme } from '../../src/theme';
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SafeAreaView,
} from 'react-native';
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

// ─── Design Tokens (Figma FIXGO – Worker Login) ─────────────────────────────
const createColors = (C) => ({
  primary: C.primary,        // Màu xanh dương thương hiệu
  primaryDark: C.primary,
  darkBlue: C.primary,       // Nút Đăng nhập xanh đậm
  white: C.paper,
  bgGray: C.input,         // Nền ô input
  borderGray: C.line,     // Viền xám mặc định
  textDark: C.ink,
  textSub: C.muted,
  red: C.error,            // Error state
  lightBlue: C.info,
  badgeWorker: C.warningBg,    // Màu badge Thợ (Vàng hổ phách)
  badgeWorkerText: C.amber,
});

export default function WorkerLoginScreen() {
  const { colors: C, isDark } = useAppTheme();
  const COLORS = React.useMemo(() => createColors(C), [C]);
  const styles = React.useMemo(() => createStyles(C, COLORS), [C, COLORS]);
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
      console.log('🔄 [FixGo Worker] Phiên đăng nhập thợ còn hiệu lực, role:', role);
      if (role === 'WORKER') {
        router.replace('/(worker)/(tabs)');
      }
    }
  }, [isCheckingSession, isAuthenticated, user]);

  // ─── Validation & Login Handler ─────────────────────────────────────────────
  const loginLock = useRef(false);
  const handleLogin = async () => {
    if (loginLock.current) return;
    console.log('⚡ [FixGo Worker Login] Bấm nút ĐĂNG NHẬP THỢ:', { identifier });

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
      return;
    }
    if (!identifier.trim()) {
      const msg = 'Vui lòng nhập Số điện thoại hoặc email đối tác';
      console.warn('⚠️ [FixGo Worker Validation]:', msg);
      setIdentifierError(true);
      setErrorMessage(msg);
      return;
    }
    if (!password) {
      const msg = 'Vui lòng nhập Mật khẩu';
      console.warn('⚠️ [FixGo Worker Validation]:', msg);
      setPasswordError(true);
      setErrorMessage(msg);
      return;
    }

    loginLock.current = true;
    try {
      setIsLoading(true);

      // Gọi API đăng nhập (/api/auth/login)
      const res = await login(identifier.trim(), password);
      console.log('🎉 [FixGo Worker Login] Đăng nhập thành công:', res?.user);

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
        (lowerMsg.includes('email') || lowerMsg.includes('điện thoại') || lowerMsg.includes('tồn tại')) &&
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

  // ═════════════════════════════════════════════════════════════════════════════
  // RENDER: Loading Session or Fonts
  // ═════════════════════════════════════════════════════════════════════════════
  if (isCheckingSession || !fontsLoaded) {
    return (
      <View style={styles.loadingScreen}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // RENDER: Main Worker Login Screen (Figma Screens 63 - 67)
  // ═════════════════════════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <SafeAreaView nativeID="worker-login-screen-container" style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex1}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* ── Top Header Navigation ────────────────────────────────────── */}
          <View nativeID="worker-login-nav-bar" style={styles.headerNav}>
            <TouchableOpacity
              nativeID="btn-back-worker-login"
              style={styles.backBtn}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={22} color={COLORS.textDark} />
            </TouchableOpacity>
            <View style={styles.badgeContainer}>
              <MaterialCommunityIcons name="toolbox" size={14} color={COLORS.badgeWorkerText} />
              <Text style={styles.badgeText}>KÊNH ĐỐI TÁC</Text>
            </View>
          </View>

          <ScrollView
            nativeID="worker-login-scroll"
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ── Header Title & Subtitle ─────────────────────────────────── */}
            <View nativeID="worker-login-header" style={styles.headerSection}>
              <Text style={styles.mainTitle}>Đăng nhập Thợ</Text>
              <Text style={styles.subTitle}>
                Chào mừng đối tác FIXGO! Hãy đăng nhập để nhận đơn và quản lý công việc sửa chữa.
              </Text>
            </View>

            {/* ── Form Container ─────────────────────────────────────────── */}
            <View nativeID="worker-login-form-container" style={styles.formContainer}>
              {/* Input: Số điện thoại hoặc email */}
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
                  color={identifierError ? COLORS.red : isIdentifierFocused ? COLORS.primary : COLORS.textSub}
                  style={styles.inputIcon}
                />
                <TextInput
                  nativeID="input-worker-login-identifier"
                  style={styles.textInput}
                  placeholder="Nhập số điện thoại hoặc email đối tác"
                  placeholderTextColor={COLORS.textSub}
                  value={identifier}
                  onChangeText={(val) => {
                    setIdentifier(val);
                    if (identifierError) setIdentifierError(false);
                    if (errorMessage) setErrorMessage('');
                  }}
                  onFocus={() => setIsIdentifierFocused(true)}
                  onBlur={() => setIsIdentifierFocused(false)}
                  autoCapitalize="none"
                  keyboardType="default"
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>

              {/* Input: Mật khẩu */}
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
                  color={passwordError ? COLORS.red : isPasswordFocused ? COLORS.primary : COLORS.textSub}
                  style={styles.inputIcon}
                />
                <TextInput
                  nativeID="input-worker-login-password"
                  style={styles.textInput}
                  placeholder="Nhập mật khẩu của bạn"
                  placeholderTextColor={COLORS.textSub}
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (passwordError) setPasswordError(false);
                    if (errorMessage) setErrorMessage('');
                  }}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
                <TouchableOpacity
                  nativeID="btn-toggle-show-worker-password"
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color={COLORS.textSub}
                  />
                </TouchableOpacity>
              </View>

              {/* Link: Quên mật khẩu? */}
              <View style={styles.forgotRow}>
                <Link href="/(auth)/forgot-password" asChild>
                  <TouchableOpacity nativeID="btn-worker-forgot-password" activeOpacity={0.7} disabled={isLoading}>
                    <Text style={styles.forgotText}>Quên mật khẩu?</Text>
                  </TouchableOpacity>
                </Link>
              </View>

              {/* Nút ĐĂNG NHẬP */}
              <TouchableOpacity
                nativeID="btn-submit-worker-login"
                style={styles.loginBtn}
                onPress={handleLogin}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color={C.onPrimary} />
                ) : (
                  <Text style={styles.loginBtnText}>Đăng nhập</Text>
                )}
              </TouchableOpacity>

              {/* Thông báo lỗi */}
              {errorMessage ? (
                <View nativeID="worker-login-error-container" style={styles.errorContainer}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.red} />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              {/* Footer 1: Đăng ký Thợ mới */}
              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Chưa có tài khoản đối tác? </Text>
                <Link href="/(auth)/register-worker" asChild>
                  <TouchableOpacity nativeID="btn-open-register-worker" activeOpacity={0.7}>
                    <Text style={styles.footerLink}>Đăng ký ngay</Text>
                  </TouchableOpacity>
                </Link>
              </View>

            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// STYLES
// ═════════════════════════════════════════════════════════════════════════════
const createStyles = (C, COLORS) => StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  safeArea: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  headerNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.bgGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.badgeWorker,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: COLORS.badgeWorkerText,
    letterSpacing: 0.5,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
  },
  headerSection: {
    marginBottom: 28,
  },
  mainTitle: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 8,
  },
  subTitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textSub,
    lineHeight: 20,
  },
  formContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgGray,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: COLORS.borderGray,
  },
  inputWrapperFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  inputWrapperError: {
    borderColor: COLORS.red,
    backgroundColor: C.errorBg,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textDark,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  eyeBtn: {
    padding: 6,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginBottom: 24,
    marginTop: -4,
  },
  forgotText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color: COLORS.primary,
  },
  loginBtn: {
    backgroundColor: COLORS.darkBlue,
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: COLORS.darkBlue,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  loginBtnText: {
    color: C.onPrimary,
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.errorBg,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: 4,
    marginBottom: 12,
    gap: 6,
  },
  errorText: {
    color: COLORS.red,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  footerText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textSub,
  },
  footerLink: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: COLORS.primary,
  },

});
