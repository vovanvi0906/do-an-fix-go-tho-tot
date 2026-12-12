import { useAppTheme } from '../../../src/theme';
import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { LiveFaceCamera } from '../../../src/features/face-verification/components/LiveFaceCamera';
import { FaceEnrolledCard } from '../../../src/features/face-verification/components/FaceEnrolledCard';
import { isCurrentFaceProof } from '../../../src/features/face-verification/services/proof';
import { FACE_BLOCKERS } from '../../../src/features/face-verification/utils/faceStatus';
import { BiometricOvalFrame, VerificationResultModal, useFaceVerification } from '../../../src/features/face-verification';

const STATUS_TEXT = {
  ENROLLED: 'Khuôn mặt đã đăng ký. Xác thực riêng cho từng công việc khi đã đến nơi.',
  WITHDRAWN: 'Đồng ý đã được thu hồi và mẫu đã xóa. Bạn có thể đồng ý lại và đăng ký mẫu mới.',
  LEGACY_UNTRUSTED: 'Ảnh đăng ký cũ cần được kiểm tra lại. Ảnh đại diện không được dùng để xác thực.',
};

export default function FaceVerificationScreen() {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const orderId = typeof params.orderId === 'string' && params.orderId ? params.orderId : undefined;
  const requestedMode = typeof params.mode === 'string' ? params.mode : undefined;
  const mode = ['enrollment', 'reset', 'daily'].includes(requestedMode) ? requestedMode : orderId ? 'order' : 'enrollment';
  const [consent, setConsent] = useState(false);
  const flow = useFaceVerification(orderId, undefined, mode, { embeddedCamera: true });
  const registration = mode === 'enrollment' || mode === 'reset';
  const remote = registration && flow.status?.enrollmentMethod === 'REMOTE_IDENTITY_REVIEW';
  const hasOrderProof = mode === 'order' && flow.status?.canUseOrderProof === true &&
    isCurrentFaceProof(flow.status.orderProof, 'ORDER', orderId);
  const canSaveConsentAndCapture = mode === 'enrollment' && consent && flow.status?.consentRequired &&
    !!flow.status.requiredConsentVersion && flow.status.enrollmentStatus !== 'ENROLLED' &&
    flow.status.blockers?.includes('CONSENT_REQUIRED') && flow.status.blockers.every(code => code === 'CONSENT_REQUIRED');
  const canCapture = (!remote || !!flow.documentUri) && (mode !== 'enrollment' || consent) && !hasOrderProof && ( mode === 'enrollment' ? flow.status?.canEnroll || canSaveConsentAndCapture : mode === 'reset' ? false : orderId ? flow.status?.canVerifyOrder : flow.status?.canVerifyDaily);
  const title = mode === 'reset' ? 'Cấp lại đăng ký khuôn mặt' : mode === 'enrollment' ? 'Đăng ký khuôn mặt' : orderId ? 'Xác thực trước khi làm' : 'Check-in đầu ca';
  const leave = () => { flow.cancel(); router.back(); };
  const retry = () => {
    const retake = flow.result?.retryCapture === true;
    flow.reset();
    if (retake) void flow.takeSelfie(consent);
  };
  const navigate = next => { flow.cancel(); setConsent(false); router.replace({ pathname: '/(worker)/verification/face', params: { mode: next, ...(orderId ? { orderId } : {}) } }); };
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
  const isAlreadyEnrolled = registration && ['ENROLLED', 'PENDING_IDENTITY_REVIEW'].includes(flow.status?.enrollmentStatus);
  const busy = flow.loadingStatus || flow.isAnalyzing;
  const blockers = hasOrderProof ? [] : (flow.status?.blockers || []).filter(code => !(canSaveConsentAndCapture && code === 'CONSENT_REQUIRED'));
  const statusText = flow.statusError || (flow.loadingStatus ? 'Đang kiểm tra trạng thái…' : flow.status
    ? STATUS_TEXT[flow.status.enrollmentStatus] || 'Chưa có mẫu khuôn mặt. Đồng ý sử dụng khuôn mặt và kiểm tra các điều kiện bên dưới để đăng ký.'
    : 'Chưa tải được trạng thái.');
  return (
    <ScrollView nativeID="face-screen-container" contentContainerStyle={styles.container}>
      <TouchableOpacity nativeID="face-back-button" accessibilityRole="button" accessibilityLabel="Quay lại và hủy xác thực" onPress={leave} style={styles.back}>
        <Text style={styles.backText}>← Quay lại</Text>
      </TouchableOpacity>
      {isAlreadyEnrolled ? (
        <FaceEnrolledCard status={flow.status} busy={busy} onWithdraw={flow.withdraw} onRefresh={flow.refresh}
          backLabel={orderId ? 'Quay lại công việc' : 'Xong'} onBack={orderId ? finishFlow : leave} />
      ) : (
        <>
          <Text nativeID="face-title" accessibilityRole="header" style={styles.title}>{title}</Text>
          <Text nativeID="face-guidance" style={styles.message}>
            {registration ? 'Chụp mặt giấy tờ có chân dung, sau đó chụp khuôn mặt. Admin sẽ xem hai ảnh từ lượt đăng ký này để đối chiếu danh tính. Chỉ mẫu được duyệt mới dùng để xác thực theo đơn.' : orderId ? 'Xác nhận bạn đã có mặt tại nhà khách: chụp khuôn mặt, sau đó gửi ảnh để xác thực. Khi thành công, quay lại đơn để chụp ảnh hiện trạng trước khi làm.' : 'Chụp khuôn mặt, sau đó gửi ảnh để xác nhận check-in đầu ca. Chọn nơi đủ sáng và nhìn thẳng vào camera.'}
          </Text>
          <View nativeID="face-status-panel" accessibilityLiveRegion="polite" style={[styles.panel, flow.statusError && styles.panelError]}>
            {flow.loadingStatus ? <ActivityIndicator accessibilityLabel="Đang tải trạng thái" /> : null}
            <Text nativeID="face-status-text" style={[styles.statusText, flow.statusError && styles.statusTextError]}>{statusText}</Text>
            <TouchableOpacity nativeID="face-refresh-button" accessibilityRole="button" accessibilityState={{ disabled: busy }} onPress={flow.refresh} disabled={busy} style={styles.link}>
              <Text style={styles.linkText}>Kiểm tra lại trạng thái</Text>
            </TouchableOpacity>
          </View>
          {flow.status?.padNotice ? <Text nativeID="face-pad-notice" style={styles.blocker}>{flow.status.padNotice}</Text> : null}
          {hasOrderProof ? <TouchableOpacity accessibilityRole="button" onPress={finishFlow} style={styles.secondary}><Text style={{ color: C.ink }}>Bằng chứng theo đơn còn hiệu lực — tiếp tục công việc</Text></TouchableOpacity> : null}
          {blockers.map(code => <Text key={code} nativeID={`face-blocker-${code.toLowerCase()}`} style={styles.blocker}>{FACE_BLOCKERS[code] || 'Điều kiện xác thực chưa sẵn sàng.'}</Text>)}
          {mode !== 'reset' ? <View nativeID="face-camera-frame"><BiometricOvalFrame imageUri={flow.imageUri} isAnalyzing={flow.isAnalyzing} /></View> : null}
          {registration ? <TouchableOpacity nativeID="face-consent-checkbox" accessibilityRole="checkbox" accessibilityState={{ checked: consent }} onPress={() => setConsent(value => !value)} style={[styles.consentBox, consent && styles.consentBoxActive]}>
            <Text style={styles.consentText}>{consent ? '☑' : '☐'}  {remote ? 'Tôi đồng ý dùng khuôn mặt để xác thực và lưu tạm hai ảnh để Admin duyệt danh tính' : 'Tôi đồng ý dùng khuôn mặt để xác thực'}</Text>
            <Text style={styles.consentNote}>{remote ? 'Ảnh khuôn mặt và mặt giấy tờ có chân dung được mã hóa, chỉ Admin được xem; xóa sau khi duyệt, từ chối, thu hồi hoặc tối đa 24 giờ. Vector mã hóa được giữ để xác thực theo đơn đến khi bạn thu hồi.' : flow.status?.requiredConsentVersion ? `Theo bản ${flow.status.requiredConsentVersion}. Đồng ý chỉ được lưu khi bạn bấm Chụp khuôn mặt; có thể thu hồi và xóa mẫu trong ứng dụng.` : 'Bước kiểm tra điều kiện chưa thu nhận hoặc lưu khuôn mặt.'}</Text>
          </TouchableOpacity> : null}
          {remote && mode === 'enrollment' ? <View style={styles.panel}>
            <Text style={styles.consentText}>1. Chụp mặt giấy tờ có chân dung</Text>
            <Text style={styles.message}>Dùng giấy tờ của chính bạn. Chụp rõ chân dung, họ tên và toàn bộ mặt giấy tờ, tránh lóa sáng.</Text>
            <Text style={styles.message}>Sau khi chụp, kéo ảnh và dùng hai ngón tay để thu phóng trong khung cắt. Giữ đủ bốn góc giấy tờ rồi bấm xác nhận.</Text>
            {flow.documentUri ? <Image source={{ uri: flow.documentUri }} accessibilityLabel="Ảnh giấy tờ đã chụp" style={{ width: '100%', height: 180, borderRadius: 12 }} resizeMode="contain" /> : null}
            {flow.documentUri ? <Text style={styles.consentNote}>Kiểm tra ảnh đã cắt: phải thấy rõ chân dung, họ tên và đủ bốn góc. Nếu bị cắt mất thông tin hoặc lóa sáng, hãy chụp lại.</Text> : null}
            <TouchableOpacity accessibilityRole="button" disabled={!consent || flow.isAnalyzing} onPress={() => flow.takeDocument(consent)} style={[styles.secondary, (!consent || flow.isAnalyzing) && { opacity: .5 }]}><Text style={{ color: C.ink }}>{flow.documentUri ? 'Chụp lại giấy tờ' : 'Chụp giấy tờ có chân dung'}</Text></TouchableOpacity>
            <Text style={styles.consentText}>2. Chụp khuôn mặt và gửi cùng giấy tờ</Text>
          </View> : null}
          {registration && flow.status && !flow.status.requiredConsentVersion ? <TouchableOpacity nativeID="face-preflight-button" accessibilityRole="button" accessibilityState={{ disabled: !consent || flow.isAnalyzing }} disabled={!consent || flow.isAnalyzing} onPress={() => flow.preflight(consent)} style={styles.secondary}>
            <Text style={{ color: C.ink }}>Kiểm tra điều kiện {mode === 'reset' ? 'cấp lại' : 'đăng ký'}</Text>
          </TouchableOpacity> : null}
          {hasOrderProof || flow.imageUri ? null : mode !== 'reset' ? <TouchableOpacity nativeID="face-capture-button" accessibilityRole="button" accessibilityState={{ disabled: !canCapture || flow.isAnalyzing }} disabled={!canCapture || flow.isAnalyzing} onPress={() => flow.takeSelfie(consent)} style={[styles.primaryBtn, (!canCapture || flow.isAnalyzing) && styles.primaryBtnDisabled]}>
            <Text style={styles.primaryBtnText}>{canCapture ? 'Chụp khuôn mặt' : 'Chụp ảnh — chưa sẵn sàng'}</Text>
          </TouchableOpacity> : <Text nativeID="face-reset-guidance" style={styles.message}>Không ghi đè mẫu đang có. Để đăng ký lại, hãy thu hồi và xóa mẫu cũ, sau đó vào Đăng ký lần đầu để lưu đồng ý và quét mẫu mới.</Text>}
          {flow.imageUri && !hasOrderProof ? <Text nativeID="face-capture-guidance" style={styles.message}>
            {registration ? 'Đã chụp ảnh. Bấm “Gửi ảnh để đăng ký” để lưu đăng ký khuôn mặt.' : 'Đã chụp ảnh. Bấm “Gửi ảnh để xác thực” để kiểm tra danh tính. Chụp ảnh xong chưa hoàn tất xác thực.'}
          </Text> : null}
          {flow.imageUri && !hasOrderProof ? <TouchableOpacity nativeID="face-submit-button" accessibilityRole="button" disabled={flow.isAnalyzing || (remote && !consent)} onPress={() => flow.verify(consent)} style={styles.primaryBtn}><Text style={styles.primaryBtnText}>{flow.isAnalyzing ? 'Đang xác thực…' : registration ? 'Gửi ảnh để đăng ký' : 'Gửi ảnh để xác thực'}</Text></TouchableOpacity> : null}
          <View style={styles.links}>
            {flow.status?.enrollmentStatus !== 'ENROLLED' ? <TouchableOpacity nativeID="face-enrollment-button" accessibilityRole="button" onPress={() => navigate('enrollment')} style={styles.link}><Text style={styles.linkText}>Đăng ký lần đầu</Text></TouchableOpacity> : null}
            <TouchableOpacity nativeID="face-reset-button" accessibilityRole="button" onPress={() => navigate('reset')} style={styles.link}><Text style={styles.linkText}>Cần cấp lại đăng ký?</Text></TouchableOpacity>
          </View>
        </>
      )}
      <LiveFaceCamera visible={flow.cameraVisible} onCapture={flow.acceptCapture} onClose={flow.closeCamera} />
      <VerificationResultModal visible={flow.showModal} result={flow.result} onClose={flow.result?.enrolled || flow.result?.verified ? finishFlow : flow.reset} onRetry={retry} successLabel={flow.result?.enrolled ? 'Tiếp tục' : 'Về công việc'} />
    </ScrollView>
  );
}
const createStyles = (C) => StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: C.bg, padding: 20, paddingTop: 20, gap: 12 },
  back: { alignSelf: 'flex-start', paddingVertical: 6 },
  backText: { color: C.green, fontSize: 14, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', color: C.ink },
  message: { fontSize: 14, color: C.muted, lineHeight: 20 },
  panel: { backgroundColor: C.mint, borderColor: C.line, borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
  panelError: { backgroundColor: C.warningBg },
  statusText: { fontSize: 13, color: C.green, fontWeight: '500', lineHeight: 19 },
  statusTextError: { color: C.amber },
  blocker: { fontSize: 12, color: C.amber, lineHeight: 18 },
  consentBox: { backgroundColor: C.paper, borderColor: C.line, borderWidth: 1, padding: 14, borderRadius: 12, gap: 6 },
  consentBoxActive: { backgroundColor: C.mint, borderColor: C.green },
  consentText: { fontSize: 14, fontWeight: '600', color: C.ink },
  consentNote: { fontSize: 12, color: C.muted, lineHeight: 17 },
  primaryBtn: { backgroundColor: C.primary, paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  primaryBtnDisabled: { backgroundColor: C.disabled },
  primaryBtnText: { color: C.onPrimary, fontSize: 15, fontWeight: '700' },
  secondary: { borderColor: C.line, borderWidth: 1, padding: 14, borderRadius: 12 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16 },
  link: { alignSelf: 'flex-start', paddingVertical: 6 },
  linkText: { color: C.green, fontSize: 13, fontWeight: '600' },
});
