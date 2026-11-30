import { useAppTheme } from '../../../src/theme';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { LiveFaceCamera } from '../../../src/features/face-verification/components/LiveFaceCamera';
import { isCurrentFaceProof } from '../../../src/features/face-verification/services/proof';
import { FACE_BLOCKERS } from '../../../src/features/face-verification/utils/faceStatus';
import { BiometricOvalFrame, VerificationResultModal, useFaceVerification } from '../../../src/features/face-verification';

export default function FaceVerificationScreen() {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const orderId = typeof params.orderId === 'string' && params.orderId ? params.orderId : undefined;
  const requestedMode = typeof params.mode === 'string' ? params.mode : undefined;
  const mode = ['enrollment', 'reset', 'daily'].includes(requestedMode) ? requestedMode : orderId ? 'order' : 'enrollment';
  const [consent, setConsent] = useState(true);
  const flow = useFaceVerification(orderId, undefined, mode, { embeddedCamera: true });
  const registration = mode === 'enrollment' || mode === 'reset';
  const hasOrderProof = mode === 'order' && flow.status?.canUseOrderProof === true &&
    isCurrentFaceProof(flow.status.orderProof, 'ORDER', orderId);
  const canSaveConsentAndCapture = mode === 'enrollment' && consent && flow.status?.consentRequired &&
    !!flow.status.requiredConsentVersion && flow.status.enrollmentStatus !== 'ENROLLED' &&
    flow.status.blockers?.includes('CONSENT_REQUIRED') && flow.status.blockers.every(code => code === 'CONSENT_REQUIRED');
  const canCapture = (mode !== 'enrollment' || consent) && !hasOrderProof && ( mode === 'enrollment' ? flow.status?.canEnroll || canSaveConsentAndCapture : mode === 'reset' ? false : orderId ? flow.status?.canVerifyOrder : flow.status?.canVerifyDaily);
  const title = mode === 'reset' ? 'Cấp lại đăng ký khuôn mặt' : mode === 'enrollment' ? 'Đăng ký khuôn mặt' : orderId ? 'Xác thực trước công việc' : 'Check-in đầu ca';
  const leave = () => { flow.cancel(); router.back(); };
  const navigate = next => { flow.cancel(); setConsent(true); router.replace({ pathname: '/(worker)/verification/face', params: { mode: next, ...(orderId ? { orderId } : {}) } }); };
  const finishFlow = () => {
    flow.cancel();
    if (orderId) {
      const state = navigation.getState();
      const previous = state.routes[state.index - 1];
      // Return to the mounted job when possible: it owns the pending BEFORE scene draft.
      if (previous?.name === 'job/[id]' && previous.params?.id === orderId) router.back();
      else router.replace({ pathname: '/(worker)/job/[id]', params: { id: orderId } });
    } else router.replace('/(worker)/(tabs)');
  };
  const isAlreadyEnrolled = registration && flow.status?.enrollmentStatus === 'ENROLLED';
  return (
    <ScrollView nativeID="face-screen-container" contentContainerStyle={styles.container}>
      {isAlreadyEnrolled ? (
        <View style={styles.enrolledCard}>
          <Text style={styles.enrolledBadge}>✓ ĐÃ ĐĂNG KÝ</Text>
          <Text style={styles.title}>Khuôn mặt đã được xác thực</Text>
          <Text style={styles.message}>
            Mẫu khuôn mặt của bạn đã sẵn sàng để đối chiếu khi nhận và thực hiện đơn hàng.
          </Text>
          <TouchableOpacity onPress={leave} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Quay lại Trang chủ</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => Alert.alert('Đăng ký lại khuôn mặt?', 'Mẫu cũ sẽ bị xóa để bạn quét lại mẫu mới.', [
              { text: 'Hủy', style: 'cancel' },
              { text: 'Xóa & quét lại', style: 'destructive', onPress: flow.withdraw },
            ])}
            style={styles.resetLink}
          >
            <Text style={styles.resetLinkText}>Xóa mẫu cũ & đăng ký lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <Text nativeID="face-title" accessibilityRole="header" style={styles.title}>{title}</Text>
          <Text nativeID="face-guidance" style={styles.message}>
            {registration ? 'Đưa khuôn mặt vào khung hình nơi đủ sáng để tạo mẫu xác thực.' : 'Nhìn thẳng, giữ khuôn mặt trong khung và chọn nơi đủ sáng.'}
          </Text>
      <View nativeID="face-status-panel" accessibilityLiveRegion="polite" style={styles.panel}>
        {flow.loadingStatus ? <ActivityIndicator accessibilityLabel="Đang tải trạng thái" /> : null}
        <Text nativeID="face-status-text" style={styles.statusText}>
          {flow.statusError || (flow.loadingStatus ? 'Đang kiểm tra trạng thái…' : flow.status ?
            flow.status.enrollmentStatus === 'ENROLLED' ? 'Khuôn mặt đã đăng ký. Sẵn sàng xác thực cho công việc.' :
            flow.status.enrollmentStatus === 'WITHDRAWN' ? 'Mẫu cũ đã xóa. Bạn có thể đồng ý và đăng ký mẫu mới.' :
            flow.status.enrollmentStatus === 'LEGACY_UNTRUSTED' ? 'Ảnh đăng ký cũ cần được cập nhật lại.' :
              'Chưa có mẫu khuôn mặt. Tick đồng ý bên dưới để bắt đầu.' : 'Chưa tải được trạng thái.')}
        </Text>
      </View>
      {hasOrderProof ? <TouchableOpacity accessibilityRole="button" onPress={finishFlow} style={styles.secondary}><Text style={{ color: C.ink }}>Bằng chứng theo đơn còn hiệu lực — tiếp tục công việc</Text></TouchableOpacity> : null}
      {(hasOrderProof ? [] : (flow.status?.blockers || []).filter(code => !(canSaveConsentAndCapture && code === 'CONSENT_REQUIRED'))).map(code => <Text key={code} nativeID={`face-blocker-${code.toLowerCase()}`} style={styles.blocker}>{FACE_BLOCKERS[code] || 'Điều kiện xác thực chưa sẵn sàng.'}</Text>)}
      {mode !== 'reset' ? <View nativeID="face-camera-frame"><BiometricOvalFrame imageUri={flow.imageUri} isAnalyzing={flow.isAnalyzing} /></View> : null}
      {registration ? <TouchableOpacity nativeID="face-consent-checkbox" accessibilityRole="checkbox" accessibilityState={{ checked: consent }} onPress={() => setConsent(value => !value)} style={[styles.consentBox, consent && styles.consentBoxActive]}>
        <Text style={styles.consentText}>{consent ? '☑' : '☐'}  Tôi đồng ý dùng khuôn mặt để xác thực</Text>
      </TouchableOpacity> : null}
      {hasOrderProof ? null : mode !== 'reset' ? <TouchableOpacity nativeID="face-capture-button" accessibilityRole="button" accessibilityState={{ disabled: !canCapture || flow.isAnalyzing }} disabled={!canCapture || flow.isAnalyzing} onPress={() => flow.takeSelfie(consent)} style={[styles.primaryBtn, (!canCapture || flow.isAnalyzing) && styles.primaryBtnDisabled]}>
        <Text style={styles.primaryBtnText}>Bắt đầu xác thực</Text>
      </TouchableOpacity> : <Text nativeID="face-reset-guidance" style={styles.message}>Không ghi đè mẫu đang có. Để đăng ký lại, hãy thu hồi và xóa mẫu cũ.</Text>}
      {flow.imageUri ? <TouchableOpacity nativeID="face-submit-button" accessibilityRole="button" disabled={flow.isAnalyzing} onPress={flow.verify} style={styles.primaryBtn}><Text style={styles.primaryBtnText}>{flow.isAnalyzing ? 'Đang xác thực…' : 'Gửi mẫu xác thực'}</Text></TouchableOpacity> : null}
          <LiveFaceCamera visible={flow.cameraVisible} onCapture={flow.acceptCapture} onClose={flow.closeCamera} />
          <VerificationResultModal visible={flow.showModal} result={flow.result} onClose={flow.result?.enrolled || flow.result?.verified ? finishFlow : flow.reset} onRetry={flow.reset} successLabel={flow.result?.enrolled ? 'Tiếp tục' : 'Về công việc'} />
        </>
      )}
    </ScrollView>
  );
}
const createStyles = (C) => StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: C.bg, padding: 20, paddingTop: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: C.ink },
  message: { fontSize: 14, color: C.muted, lineHeight: 20 },
  panel: { backgroundColor: C.mint, borderColor: C.line, borderWidth: 1, borderRadius: 12, padding: 14 },
  statusText: { fontSize: 13, color: C.green, fontWeight: '500', lineHeight: 19 },
  blocker: { fontSize: 12, color: C.amber, lineHeight: 18 },
  consentBox: { backgroundColor: C.paper, borderColor: C.line, borderWidth: 1, padding: 14, borderRadius: 12 },
  consentBoxActive: { backgroundColor: C.mint, borderColor: C.green },
  consentText: { fontSize: 14, fontWeight: '600', color: C.ink },
  primaryBtn: { backgroundColor: C.primary, paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  primaryBtnDisabled: { backgroundColor: C.disabled },
  primaryBtnText: { color: C.onPrimary, fontSize: 15, fontWeight: '700' },
  enrolledCard: { backgroundColor: C.paper, borderRadius: 16, padding: 24, gap: 14, borderWidth: 1, borderColor: C.line, marginTop: 12 },
  enrolledBadge: { alignSelf: 'flex-start', backgroundColor: C.mint, color: C.green, fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  resetLink: { backgroundColor: C.errorBg, borderColor: C.line, borderWidth: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  resetLinkText: { color: C.error, fontSize: 14, fontWeight: '700' },
  secondary: { borderColor: C.line, borderWidth: 1, padding: 14, borderRadius: 12 },
});
