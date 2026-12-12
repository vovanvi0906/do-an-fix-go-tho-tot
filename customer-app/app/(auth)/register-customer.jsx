// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { radius, spacing, typography } from '../../src/theme/tokens';
import { createRegistrationFlow, socialSignup, isProofInvalid } from '../../src/features/auth/services/registrationFlow';
// Sizefile exception: Legacy multi-step customer registration flow kept from baseline to prevent regression.
import React, { useState, useRef, useEffect } from 'react';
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
import { useRouter, Link, useLocalSearchParams } from 'expo-router';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useAuth } from '../../src/features/auth';
import { useGoogleAuth } from '../../src/hooks';
import { otpService } from '../../src/features/auth/services/otpService';

// ─── Design Tokens (Figma FIXGO – Customer Signup) ──────────────────────────
const COLORS = {
  primary: '#0084FF',
  primaryDark: '#0066CC',
  darkBlue: '#1A365D',
  white: '#FFFFFF',
  bgGray: '#F3F4F6',
  borderGray: '#E5E7EB',
  textDark: '#111827',
  textSub: '#6B7280',
  red: '#EF4444',
  green: '#10B981',
  facebookBlue: '#1877F2',
  googleRed: '#EA4335',
};

// ─── Component: Lá Cờ Việt Nam Vector ───────────────────────────────────────
const VietnamFlag = () => (
  <View style={styles.flagBox}>
    <View style={styles.vnFlag}>
      <FontAwesome name="star" size={13} color="#FFEB3B" />
    </View>
  </View>
);

export default function RegisterCustomerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isSocialOnboarding = params?.isSocialOnboarding === 'true';
  const { registerCustomer, updatePhone, googleLogin, firebaseGoogleLogin } = useAuth();
  const flow = useRef(createRegistrationFlow()).current;
  const isSocialSignup = params?.isSocialSignup === 'true';
  useEffect(() => () => { flow.clear(); if (isSocialSignup) socialSignup.clear(); }, [flow, isSocialSignup]);
  const { signInWithGoogle, isGoogleLoading } = useGoogleAuth('CUSTOMER');

  // ─── Font loading (Inter) ───────────────────────────────────────────────────
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  /**
   * Step Flow (Đơn giản hóa):
   * Step 1: Nhập Số điện thoại (Gửi Phone OTP)
   * Step 2: Nhập & Xác thực OTP Số điện thoại
   * Step 3: Tạo Mật khẩu
   * Step 4: Nhập Họ, Tên & Email -> Đăng ký tài khoản trực tiếp
   */
  const [step, setStep] = useState(1);

  // Form State
  const [phone, setPhone] = useState('');
  const [isPhoneFocused, setIsPhoneFocused] = useState(false);

  // Phone OTP State
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [focusedOtpIndex, setFocusedOtpIndex] = useState(null);
  const [countdown, setCountdown] = useState(60);
  const otpInputs = useRef([]);

  // Password State
  const [password, setPassword] = useState('');
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isConfirmPasswordFocused, setIsConfirmPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Info & Email State
  const [firstName, setFirstName] = useState('');
  const [isFirstNameFocused, setIsFirstNameFocused] = useState(false);
  const [lastName, setLastName] = useState('');
  const [isLastNameFocused, setIsLastNameFocused] = useState(false);
  const [email, setEmail] = useState('');
  const [isEmailFocused, setIsEmailFocused] = useState(false);

  // UI / Error State
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  // Timer countdown cho Phone OTP (Step 2)
  useEffect(() => {
    let timer;
    if (step === 2 && countdown > 0) {
      timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  // ─── Password Validation Rules ──────────────────────────────────────────────
  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const isPasswordValid = hasMinLength && hasLetter && hasDigit;
  const isPasswordMatch = confirmPassword.length > 0 && password === confirmPassword;

  // ─── Step 1: Gửi OTP Số điện thoại ─────────────────────────────────────────
  const handlePhoneSubmit = () => flow.run(async () => {
    setErrorMessage('');
    setHasError(false);

    const cleanPhone = phone.trim().replace(/\s/g, '');
    if (!cleanPhone) {
      setHasError(true);
      setErrorMessage('Vui lòng nhập số điện thoại');
      return;
    }
    if (cleanPhone.length < 9 || cleanPhone.length > 11) {
      setHasError(true);
      setErrorMessage('Số điện thoại không hợp lệ (9 - 11 chữ số)');
      return;
    }

    try {
      setIsLoading(true);
      flow.clear();
      await otpService.sendPhoneOtp(cleanPhone);
      setCountdown(60);
      setOtp(['', '', '', '', '', '']);
      setStep(2);
    } catch (err) {
      if (isProofInvalid(err)) { flow.clear(); setStep(1); }
      setHasError(true);
      setErrorMessage(err.message || 'Không thể gửi mã OTP. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  });

  // ─── Step 2: Xử lý và Xác thực Phone OTP ────────────────────────────────────
  const handleOtpChange = (val, idx) => {
    if (isLoading) return;
    const digits = val.replace(/[^0-9]/g, '').slice(0, 6);
    const newOtp = digits.length > 1 ? Array(6).fill('') : [...otp];
    if (digits.length > 1) digits.split('').forEach((digit, i) => { newOtp[i] = digit; });
    else newOtp[idx] = digits;
    setOtp(newOtp);
    setErrorMessage('');
    setHasError(false);
    const next = digits.length > 1 ? Math.min(digits.length, 5) : Math.min(idx + 1, 5);
    if (digits) otpInputs.current[next]?.focus();
  };

  const handleOtpKeyPress = (e, idx) => {
    if (!isLoading && e.nativeEvent.key === 'Backspace' && !otp[idx] && idx > 0) {
      setOtp(previous => previous.map((digit, i) => i === idx - 1 ? '' : digit));
      otpInputs.current[idx - 1]?.focus();
    }
  };

  const handleOtpSubmit = () => flow.run(async () => {
    const fullOtp = otp.join('');
    if (fullOtp.length < 6) {
      setHasError(true);
      setErrorMessage('Vui lòng nhập đủ 6 chữ số mã OTP');
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage('');
      setHasError(false);
      const cleanPhone = phone.trim().replace(/\s/g, '');
      const result = await otpService.verifyPhoneOtp(cleanPhone, fullOtp, 'register');
      flow.verify(cleanPhone, result);
      setOtp(['', '', '', '', '', '']);
      if (isSocialSignup) {
        const pending = socialSignup.get();
        if (!pending) throw new Error('Phiên Google hết hạn. Vui lòng đăng nhập lại.');
        const login = pending.provider === 'firebase' ? firebaseGoogleLogin : googleLogin;
        await login(pending.idToken, flow.payload(cleanPhone));
        flow.clear();
        socialSignup.clear();
        router.replace('/(user)/(tabs)');
        return;
      }

      if (isSocialOnboarding) {
        await updatePhone(cleanPhone);
        if (params?.returnTo) {
          router.replace(params.returnTo);
          return;
        }
        router.replace('/(user)/(tabs)');
        return;
      }

      setStep(3);
    } catch (err) {
      if (isProofInvalid(err)) { flow.clear(); setStep(1); }
      setHasError(true);
      setErrorMessage(err.message || 'Mã OTP không chính xác hoặc đã hết hạn');
    } finally {
      setIsLoading(false);
    }
  });

  const handleResendPhoneOtp = () => flow.run(async () => {
    if (countdown > 0 || isLoading) return;
    try {
      setIsLoading(true);
      setErrorMessage('');
      setHasError(false);
      const cleanPhone = phone.trim().replace(/\s/g, '');
      flow.clear();
      await otpService.sendPhoneOtp(cleanPhone);
      setOtp(['', '', '', '', '', '']);
      setCountdown(60);
    } catch (err) {
      if (isProofInvalid(err)) { flow.clear(); setStep(1); }
      setHasError(true);
      setErrorMessage(err.message || 'Gửi lại mã thất bại');
    } finally {
      setIsLoading(false);
    }
  });

  // ─── Step 3: Tạo Mật Khẩu ──────────────────────────────────────────────────
  const handlePasswordSubmit = () => {
    setErrorMessage('');
    setHasError(false);

    if (!password) {
      setHasError(true);
      setErrorMessage('Vui lòng nhập mật khẩu');
      return;
    }
    if (!isPasswordValid) {
      setHasError(true);
      setErrorMessage('Mật khẩu chưa đủ điều kiện bảo mật');
      return;
    }
    if (!confirmPassword) {
      setHasError(true);
      setErrorMessage('Vui lòng xác nhận lại mật khẩu');
      return;
    }
    if (password !== confirmPassword) {
      setHasError(true);
      setErrorMessage('Mật khẩu không khớp');
      return;
    }

    setStep(4);
  };

  // ─── Step 4: Nhập Họ Tên & Email -> Đăng ký tài khoản trực tiếp ─────────────
  const handleRegisterSubmit = () => flow.run(async () => {
    setErrorMessage('');
    setHasError(false);

    if (!firstName.trim()) {
      setHasError(true);
      setErrorMessage('Vui lòng nhập Họ');
      return;
    }
    if (!lastName.trim()) {
      setHasError(true);
      setErrorMessage('Vui lòng nhập Tên');
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setHasError(true);
      setErrorMessage('Vui lòng nhập địa chỉ Email');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setHasError(true);
      setErrorMessage('Địa chỉ Email không đúng định dạng');
      return;
    }

    const cleanPhone = phone.trim().replace(/\s/g, '');
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();

    try {
      setIsLoading(true);

      await registerCustomer({
        fullName,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: cleanEmail,
        ...flow.payload(cleanPhone),
        password,
      });

      flow.clear();
      router.replace('/(user)/(tabs)');
    } catch (err) {
      if (isProofInvalid(err)) { flow.clear(); setStep(1); }
      setHasError(true);
      setErrorMessage(err.message || 'Đăng ký tài khoản thất bại. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  });

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex1}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ══════════════════════════════════════════════════════════════════
                BƯỚC 1: NHẬP SỐ ĐIỆN THOẠI (Figma Screen 83 / 69 / 70)
               ══════════════════════════════════════════════════════════════════ */}
            {step === 1 && (
              <View style={styles.stepContainer}>
                {/* Nút quay lại */}
                <TouchableOpacity
                  style={[styles.backCircleBtn, { marginBottom: spacing.lg }]}
                  onPress={() => router.back()}
                  activeOpacity={0.7}
                >
                  <Ionicons name="arrow-back" size={20} color={COLORS.textDark} />
                </TouchableOpacity>

                <Text style={styles.headerTitle}>
                  {isSocialOnboarding ? 'Liên kết số điện thoại' : 'Nhập số điện thoại'}
                </Text>
                <Text style={styles.headerSubtitle}>
                  {isSocialOnboarding
                    ? 'Tài khoản Google của bạn cần có số điện thoại để sẵn sàng đặt dịch vụ. Mã OTP sẽ được gửi qua SMS để xác thực.'
                    : 'Mã OTP 6 số sẽ được gửi qua SMS để xác thực số điện thoại của bạn.'}
                </Text>

                <View style={styles.phoneInputRow}>
                  <VietnamFlag />
                  <View
                    style={[
                      styles.phoneInputWrapper,
                      isPhoneFocused && styles.inputWrapperFocused,
                      hasError && styles.inputWrapperError,
                    ]}
                  >
                    <Text style={styles.prefixText}>+84</Text>
                    <TextInput
                      style={styles.phoneInput}
                      placeholder="Số điện thoại"
                      placeholderTextColor={COLORS.textSub}
                      value={phone}
                      onChangeText={(val) => {
                        flow.clear();
                        setPhone(val);
                        if (hasError) setHasError(false);
                        if (errorMessage) setErrorMessage('');
                      }}
                      onFocus={() => setIsPhoneFocused(true)}
                      onBlur={() => setIsPhoneFocused(false)}
                      keyboardType="phone-pad"
                      autoFocus
                    />
                  </View>
                </View>

                {errorMessage ? (
                  <Text style={styles.errorText}>{errorMessage}</Text>
                ) : null}

                <TouchableOpacity
                  style={[styles.primaryBtn, isLoading && styles.btnDisabled]}
                  onPress={handlePhoneSubmit}
                  disabled={isLoading}
                  activeOpacity={0.85}
                >
                  {isLoading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Tiếp tục</Text>
                  )}
                </TouchableOpacity>

                {!isSocialOnboarding && (
                  <>
                    <View style={styles.dividerRow}>
                      <View style={styles.dividerLine} />
                      <Text style={styles.dividerText}>hoặc</Text>
                      <View style={styles.dividerLine} />
                    </View>



                    <TouchableOpacity
                      style={styles.socialFullBtn}
                      activeOpacity={0.8}
                      onPress={signInWithGoogle}
                      disabled={isLoading || isGoogleLoading}
                    >
                      {isGoogleLoading ? (
                        <ActivityIndicator size="small" color={COLORS.googleRed} />
                      ) : (
                        <FontAwesome
                          name="google"
                          size={20}
                          color={COLORS.googleRed}
                          style={styles.socialIcon}
                        />
                      )}
                      <Text style={styles.socialFullText}>
                        Đăng nhập bằng Google
                      </Text>
                    </TouchableOpacity>

                    <View style={styles.footerRow}>
                      <Text style={styles.footerText}>Đã có tài khoản? </Text>
                      <Link href="/(auth)/login" asChild>
                        <TouchableOpacity activeOpacity={0.7}>
                          <Text style={styles.footerLink}>Đăng nhập ngay</Text>
                        </TouchableOpacity>
                      </Link>
                    </View>
                  </>
                )}
              </View>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                BƯỚC 2: NHẬP MÃ OTP SĐT 6 CHỮ SỐ (Figma Screen 72 / 45)
               ══════════════════════════════════════════════════════════════════ */}
            {step === 2 && (
              <View style={styles.stepContainer}>
                <Text style={styles.headerTitle}>Nhập mã gồm 6 chữ số được gửi đến</Text>
                <Text style={styles.headerSubtitle}>
                  {phone ? `+84 ${phone.trim().slice(0, 2)}*****${phone.trim().slice(-4)}` : '+84'}
                </Text>

                <View style={styles.otpContainer}>
                  {otp.map((digit, idx) => (
                    <TextInput
                      key={idx}
                      ref={(ref) => (otpInputs.current[idx] = ref)}
                      style={[
                        styles.otpBox,
                        focusedOtpIndex === idx && styles.otpBoxFocused,
                        digit ? styles.otpBoxFilled : null,
                        hasError && styles.otpBoxError,
                      ]}
                      value={digit}
                      onChangeText={(val) => handleOtpChange(val, idx)}
                      onKeyPress={(e) => handleOtpKeyPress(e, idx)}
                      onFocus={() => setFocusedOtpIndex(idx)}
                      onBlur={() => setFocusedOtpIndex(null)}
                      keyboardType="number-pad"
                      maxLength={6}
                      editable={!isLoading}
                      selectTextOnFocus
                      textContentType="oneTimeCode"
                      autoComplete="sms-otp"
                      textAlign="center"
                      autoFocus={idx === 0}
                    />
                  ))}
                </View>

                {hasError && errorMessage ? (
                  <View style={styles.errorOtpRow}>
                    <Ionicons name="close-circle" size={16} color={COLORS.red} />
                    <Text style={styles.errorOtpText}>{errorMessage}</Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.resendBtn,
                    countdown > 0 ? styles.resendBtnDisabled : styles.resendBtnActive,
                  ]}
                  disabled={countdown > 0 || isLoading}
                  activeOpacity={0.8}
                  onPress={handleResendPhoneOtp}
                >
                  <Text
                    style={[
                      styles.resendBtnText,
                      countdown > 0 ? styles.resendBtnTextDisabled : styles.resendBtnTextActive,
                    ]}
                  >
                    {countdown > 0 ? `Gửi lại mã: ${countdown}s` : 'Gửi lại mã'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.navRow}>
                  <TouchableOpacity
                    style={styles.backCircleBtn}
                    onPress={() => setStep(1)}
                  >
                    <Ionicons name="arrow-back" size={20} color={COLORS.textDark} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.nextBtn,
                      otp.join('').length === 6 && !isLoading
                        ? styles.nextBtnActive
                        : styles.nextBtnDisabled,
                    ]}
                    onPress={handleOtpSubmit}
                    disabled={otp.join('').length !== 6 || isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator color={COLORS.white} size="small" />
                    ) : (
                      <>
                        <Text style={styles.nextBtnText}>Tiếp</Text>
                        <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                BƯỚC 3: TẠO MẬT KHẨU (Figma Screen 73 - 78)
               ══════════════════════════════════════════════════════════════════ */}
            {step === 3 && (
              <View style={styles.stepContainer}>
                <Text style={styles.headerTitle}>Tạo mật khẩu</Text>
                <Text style={styles.headerSubtitle}>
                  Mật khẩu phải có ít nhất 8 ký tự, bao gồm ít nhất một chữ cái và một chữ số
                </Text>

                <View
                  style={[
                    styles.inputWrapperWhite,
                    isPasswordFocused && styles.inputWrapperFocused,
                  ]}
                >
                  <TextInput
                    style={styles.textInput}
                    placeholder="Nhập mật khẩu"
                    placeholderTextColor={COLORS.textSub}
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setIsPasswordFocused(true)}
                    onBlur={() => setIsPasswordFocused(false)}
                    secureTextEntry={!showPassword}
                    autoFocus
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={20}
                      color={COLORS.textSub}
                    />
                  </TouchableOpacity>
                </View>

                {/* Checklist */}
                <View style={styles.checklistContainer}>
                  <View style={styles.checklistItem}>
                    <Ionicons
                      name={hasMinLength ? 'checkmark-circle' : 'close-circle'}
                      size={18}
                      color={hasMinLength ? COLORS.green : COLORS.red}
                    />
                    <Text
                      style={[
                        styles.checklistText,
                        hasMinLength && styles.checklistTextValid,
                      ]}
                    >
                      Có ít nhất 8 ký tự
                    </Text>
                  </View>

                  <View style={styles.checklistItem}>
                    <Ionicons
                      name={hasLetter ? 'checkmark-circle' : 'close-circle'}
                      size={18}
                      color={hasLetter ? COLORS.green : COLORS.red}
                    />
                    <Text
                      style={[
                        styles.checklistText,
                        hasLetter && styles.checklistTextValid,
                      ]}
                    >
                      Có một chữ cái
                    </Text>
                  </View>

                  <View style={styles.checklistItem}>
                    <Ionicons
                      name={hasDigit ? 'checkmark-circle' : 'close-circle'}
                      size={18}
                      color={hasDigit ? COLORS.green : COLORS.red}
                    />
                    <Text
                      style={[
                        styles.checklistText,
                        hasDigit && styles.checklistTextValid,
                      ]}
                    >
                      Có một chữ số
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.inputWrapperWhite,
                    isConfirmPasswordFocused && styles.inputWrapperFocused,
                  ]}
                >
                  <TextInput
                    style={styles.textInput}
                    placeholder="Xác nhận lại mật khẩu"
                    placeholderTextColor={COLORS.textSub}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    onFocus={() => setIsConfirmPasswordFocused(true)}
                    onBlur={() => setIsConfirmPasswordFocused(false)}
                    secureTextEntry={!showConfirmPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <Ionicons
                      name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={20}
                      color={COLORS.textSub}
                    />
                  </TouchableOpacity>
                </View>

                {confirmPassword.length > 0 && (
                  <View style={styles.matchStatusRow}>
                    <Ionicons
                      name={isPasswordMatch ? 'checkmark-circle' : 'close-circle'}
                      size={16}
                      color={isPasswordMatch ? COLORS.green : COLORS.red}
                    />
                    <Text
                      style={[
                        styles.matchStatusText,
                        { color: isPasswordMatch ? COLORS.green : COLORS.red },
                      ]}
                    >
                      {isPasswordMatch ? 'Mật khẩu chính xác' : 'Mật khẩu không khớp'}
                    </Text>
                  </View>
                )}

                {errorMessage ? (
                  <Text style={styles.errorText}>{errorMessage}</Text>
                ) : null}

                <View style={styles.navRow}>
                  <TouchableOpacity
                    style={styles.backCircleBtn}
                    onPress={() => setStep(2)}
                  >
                    <Ionicons name="arrow-back" size={20} color={COLORS.textDark} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.nextBtn,
                      isPasswordValid && isPasswordMatch
                        ? styles.nextBtnActive
                        : styles.nextBtnDisabled,
                    ]}
                    onPress={handlePasswordSubmit}
                    disabled={!isPasswordValid || !isPasswordMatch}
                  >
                    <Text style={styles.nextBtnText}>Tiếp</Text>
                    <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                BƯỚC 4: NHẬP HỌ TÊN VÀ EMAIL -> ĐĂNG KÝ
               ══════════════════════════════════════════════════════════════════ */}
            {step === 4 && (
              <View style={styles.stepContainer}>
                <Text style={styles.headerTitle}>Nhập họ tên và email</Text>
                <Text style={styles.headerSubtitle}>
                  Nhập thông tin cá nhân của bạn để hoàn tất tạo tài khoản FixGo.
                </Text>

                <View style={styles.nameRow}>
                  <View
                    style={[
                      styles.nameInputWrapper,
                      { marginRight: spacing.sm },
                      isFirstNameFocused && styles.inputWrapperFocused,
                    ]}
                  >
                    <TextInput
                      style={styles.textInput}
                      placeholder="Họ"
                      placeholderTextColor={COLORS.textSub}
                      value={firstName}
                      onChangeText={(val) => {
                        setFirstName(val);
                        if (errorMessage) setErrorMessage('');
                      }}
                      onFocus={() => setIsFirstNameFocused(true)}
                      onBlur={() => setIsFirstNameFocused(false)}
                      autoFocus
                    />
                  </View>
                  <View
                    style={[
                      styles.nameInputWrapper,
                      { marginLeft: spacing.sm },
                      isLastNameFocused && styles.inputWrapperFocused,
                    ]}
                  >
                    <TextInput
                      style={styles.textInput}
                      placeholder="Tên"
                      placeholderTextColor={COLORS.textSub}
                      value={lastName}
                      onChangeText={(val) => {
                        setLastName(val);
                        if (errorMessage) setErrorMessage('');
                      }}
                      onFocus={() => setIsLastNameFocused(true)}
                      onBlur={() => setIsLastNameFocused(false)}
                    />
                  </View>
                </View>

                {/* Input Email */}
                <View
                  style={[
                    styles.inputWrapperWhite,
                    { marginTop: spacing.md },
                    isEmailFocused && styles.inputWrapperFocused,
                  ]}
                >
                  <TextInput
                    style={styles.textInput}
                    placeholder="Email (vd: example@gmail.com)"
                    placeholderTextColor={COLORS.textSub}
                    value={email}
                    onChangeText={(val) => {
                      setEmail(val);
                      if (errorMessage) setErrorMessage('');
                    }}
                    onFocus={() => setIsEmailFocused(true)}
                    onBlur={() => setIsEmailFocused(false)}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {errorMessage ? (
                  <Text style={styles.errorText}>{errorMessage}</Text>
                ) : null}

                <View style={styles.navRow}>
                  <TouchableOpacity
                    style={styles.backCircleBtn}
                    onPress={() => setStep(3)}
                  >
                    <Ionicons name="arrow-back" size={20} color={COLORS.textDark} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.nextBtn,
                      firstName.trim() && lastName.trim() && email.trim() && !isLoading
                        ? styles.nextBtnActive
                        : styles.nextBtnDisabled,
                    ]}
                    onPress={handleRegisterSubmit}
                    disabled={!firstName.trim() || !lastName.trim() || !email.trim() || isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator color={COLORS.white} size="small" />
                    ) : (
                      <>
                        <Text style={styles.nextBtnText}>Đăng ký</Text>
                        <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.white} />
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// STYLES – Chuẩn xác Figma FIXGO Signup Customer
// ═════════════════════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.section,
  },
  loadingText: {
    marginTop: spacing.lg,
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_500Medium',
    color: COLORS.textSub,
    textAlign: 'center',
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.section,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  stepContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  emailIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  headerTitle: {
    fontSize: typography.title.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: spacing.sm,
  },
  headerSubtitle: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textSub,
    marginBottom: spacing.section,
    lineHeight: typography.caption.lineHeight,
  },
  emailHighlight: {
    fontFamily: 'Inter_600SemiBold',
    color: COLORS.textDark,
  },

  // ─── Phone Input Row (Step 1) ───────────────────────────────────────────────
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.md,
  },
  flagBox: {
    width: 52,
    height: 52,
    backgroundColor: COLORS.bgGray,
    borderRadius: radius.control,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: COLORS.borderGray,
  },
  vnFlag: {
    width: 28,
    height: 19,
    backgroundColor: '#DA251D',
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 1,
    elevation: 1,
  },
  phoneInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgGray,
    borderRadius: radius.control,
    height: 52,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderColor: COLORS.borderGray,
  },
  inputWrapperFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  inputWrapperError: {
    borderColor: COLORS.red,
    backgroundColor: '#FEF2F2',
  },
  prefixText: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color: COLORS.textDark,
    marginRight: spacing.sm,
  },
  phoneInput: {
    flex: 1,
    height: '100%',
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textDark,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },

  // ─── Primary Button ────────────────────────────────────────────────────────
  primaryBtn: {
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: radius.control,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  btnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
  },
  errorText: {
    color: COLORS.red,
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },

  // ─── Divider ────────────────────────────────────────────────────────────────
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.section,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.borderGray,
  },
  dividerText: {
    paddingHorizontal: spacing.md,
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textSub,
  },

  // ─── Social Full Width Buttons ──────────────────────────────────────────────
  socialFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bgGray,
    borderRadius: radius.control,
    height: 50,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: COLORS.borderGray,
  },
  socialIcon: {
    marginRight: spacing.sm,
  },
  socialFullText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_500Medium',
    color: COLORS.textDark,
    textAlign: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  footerText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textSub,
  },
  footerLink: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ─── OTP Styles ─────────────────────────────────────────────────────────────
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: spacing.section,
  },
  otpBox: {
    width: 48,
    height: 54,
    borderRadius: radius.control,
    backgroundColor: '#E5E7EB',
    fontSize: typography.title.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: COLORS.textDark,
    borderWidth: 1.5,
    borderColor: 'transparent',
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingHorizontal: spacing.none,
    paddingVertical: spacing.none,
    ...(Platform.OS === 'web'
      ? {
        outlineStyle: 'none',
        textAlign: 'center',
        lineHeight: '50px',
      }
      : {}),
  },
  otpBoxFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  otpBoxFilled: {
    borderColor: COLORS.primary,
    backgroundColor: '#EFF6FF',
  },
  otpBoxError: {
    borderColor: COLORS.red,
    backgroundColor: '#FEF2F2',
  },
  errorOtpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  errorOtpText: {
    color: COLORS.red,
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_500Medium',
  },
  resendBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.compact,
    alignSelf: 'center',
    marginBottom: spacing.xxl,
  },
  resendBtnDisabled: {
    backgroundColor: '#D1D5DB',
  },
  resendBtnActive: {
    backgroundColor: COLORS.primary,
  },
  resendBtnText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500',
  },
  resendBtnTextDisabled: {
    color: '#6B7280',
  },
  resendBtnTextActive: {
    color: COLORS.white,
  },

  // ─── Input Wrapper Standard ─────────────────────────────────────────────────
  inputWrapperWhite: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgGray,
    borderRadius: radius.control,
    height: 52,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderColor: COLORS.borderGray,
    marginBottom: spacing.lg,
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textDark,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  eyeBtn: {
    padding: spacing.xs,
  },

  // ─── Password Checklist ─────────────────────────────────────────────────────
  checklistContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checklistText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_400Regular',
    color: COLORS.textSub,
  },
  checklistTextValid: {
    color: COLORS.green,
    fontFamily: 'Inter_500Medium',
  },
  matchStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: -8,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  matchStatusText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_500Medium',
  },

  // ─── Name Step Row (Step 4) ─────────────────────────────────────────────────
  nameRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  nameInputWrapper: {
    flex: 1,
    backgroundColor: COLORS.bgGray,
    borderRadius: radius.control,
    height: 52,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderColor: COLORS.borderGray,
  },

  // ─── Navigation Row (Back & Next) ───────────────────────────────────────────
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.section,
  },
  backCircleBtn: {
    width: 46,
    height: 46,
    borderRadius: radius.card,
    backgroundColor: COLORS.bgGray,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderGray,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.section,
    height: 46,
    borderRadius: radius.card,
    gap: spacing.xs,
  },
  nextBtnActive: {
    backgroundColor: COLORS.primary,
  },
  nextBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  nextBtnText: {
    color: COLORS.white,
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
  },
});
