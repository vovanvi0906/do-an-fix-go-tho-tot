import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { FACE_BLOCKERS } from '../../face-verification/utils/faceStatus';
import { BeforePhotoCapture } from './BeforePhotoCapture';

/** Formats remaining ms until order face proof expires (MM:SS). */
export function formatProofRemaining(expiresAt, now = Date.now()) {
  const diff = Math.max(0, Math.floor((Date.parse(expiresAt) - now) / 1000));
  if (!Number.isFinite(diff)) return '';
  const mins = String(Math.floor(diff / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function ArrivedStepSection({
  id, userId, pending, isFaceChecked, hasBefore, step, face, faceError,
  now, draft, reload, rejectBefore, onOpenFace, onStartWork,
}) {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const remaining = isFaceChecked ? formatProofRemaining(face?.orderProof?.expiresAt, now) : '';
  const blockers = !isFaceChecked ? (face?.blockers || []) : [];

  return (
    <View style={styles.section} nativeID="worker-arrived-checklist">
      <View style={styles.headingRow}>
        <View style={styles.headingIcon}><Ionicons name={step === 'FACE' ? 'scan-outline' : step === 'BEFORE' ? 'camera-outline' : 'play-outline'} size={26} color={C.primary} /></View>
        <View style={styles.headingCopy}>
          <Text style={styles.eyebrow}>VIỆC CẦN LÀM TIẾP THEO</Text>
          <Text nativeID="worker-job-step" style={styles.stepTitle}>
            {step === 'FACE' ? 'Xác minh khuôn mặt' : step === 'BEFORE' ? 'Chụp hiện trạng trước khi làm' : 'Bắt đầu công việc'}
          </Text>
        </View>
      </View>
      <Text style={styles.description}>
        {step === 'FACE' ? 'Xác minh bạn đã có mặt tại nhà khách, sau đó chụp ảnh hiện trạng.'
          : step === 'BEFORE' ? 'Chụp rõ khu vực hư hỏng và lưu ảnh trước khi sửa chữa.'
          : 'Đã đủ điều kiện. Bấm nút bên dưới để bắt đầu sửa chữa và đếm thời gian làm việc.'}
      </Text>
      <View style={styles.checklist}>
        {[
          { label: 'Xác minh', done: isFaceChecked, active: !isFaceChecked },
          { label: 'Ảnh trước khi làm', done: hasBefore, active: isFaceChecked && !hasBefore },
          { label: 'Bắt đầu', done: false, active: isFaceChecked && hasBefore },
        ].map((item, index) => (
          <View key={item.label} style={styles.checkItem}>
            <View style={[styles.stepCircle, item.done && styles.doneCircle, item.active && styles.activeCircle]}>
              {item.done ? <Ionicons name="checkmark" size={16} color={C.onPrimary} />
                : <Text style={[styles.stepNumber, item.active && { color: C.onPrimary }]}>{index + 1}</Text>}
            </View>
            <Text style={[styles.checkLabel, (item.active || item.done) && { color: C.ink, fontWeight: '700' }]}>{item.label}</Text>
          </View>
        ))}
      </View>
      {isFaceChecked ? (
        <Text nativeID="worker-face-countdown" accessibilityLiveRegion="none" style={styles.checkedBanner}>
          {`Đã check-in khuôn mặt thành công${remaining ? ` (còn ${remaining})` : ''}. ${hasBefore ? 'Bấm Bắt đầu công việc trước khi hết hạn.' : 'Chụp và lưu ảnh, sau đó bấm Bắt đầu công việc trước khi hết hạn.'}`}
        </Text>
      ) : (
        <Text style={styles.pendingHint}>
          Mỗi lượt check-in có hiệu lực 5 phút để chụp ảnh BEFORE và bấm Bắt đầu công việc.
        </Text>
      )}
      {!isFaceChecked ? (
        <TouchableOpacity accessibilityRole="button" style={[styles.btnPrimary, pending && styles.btnDisabled]} disabled={pending} onPress={onOpenFace} activeOpacity={0.8}>
          <Ionicons name="finger-print" size={18} color={C.onPrimary} style={{ marginRight: spacing.xs }} />
          <Text style={styles.btnText}>CHECK-IN KHUÔN MẶT THỢ (AI FACE)</Text>
        </TouchableOpacity>
      ) : null}
      {faceError ? <Text accessibilityRole="alert" style={styles.metaText}>{faceError}</Text> : null}
      {blockers.map(code => <Text key={code} style={styles.metaText}>{FACE_BLOCKERS[code] || 'Điều kiện xác thực chưa sẵn sàng.'}</Text>)}
      {isFaceChecked && !hasBefore ? (
        <BeforePhotoCapture key={`${userId}:${id}`} orderId={id} enabled={isFaceChecked && !pending}
          onSaved={reload} draft={draft} onRejected={rejectBefore} />
      ) : null}
      {hasBefore ? <Text style={styles.savedText}>Máy chủ đã lưu ảnh BEFORE.</Text> : null}
      <TouchableOpacity nativeID="worker-job-start-button" accessibilityRole="button"
        style={[styles.btnPrimary, (!isFaceChecked || !hasBefore) && styles.lockedButton, pending && styles.btnDisabled]}
        disabled={pending || !isFaceChecked || !hasBefore} onPress={onStartWork}>
        <Ionicons name={isFaceChecked && hasBefore ? "play" : "lock-closed-outline"} size={18} color={isFaceChecked && hasBefore ? C.onPrimary : C.muted} />
        <Text style={[styles.btnText, (!isFaceChecked || !hasBefore) && { color: C.muted }]}>
          {!isFaceChecked ? 'CHỜ XÁC THỰC THEO ĐƠN' : !hasBefore ? 'CHỜ ẢNH BEFORE' : 'BẮT ĐẦU LÀM & ĐẾM GIỜ'}
        </Text>
      </TouchableOpacity>
      {!isFaceChecked || !hasBefore ? <Text style={styles.lockHint}>Hoàn thành các bước trên để mở nút bắt đầu.</Text> : null}
      <TouchableOpacity nativeID="worker-job-refresh" disabled={pending} onPress={reload}>
        <Text style={styles.refreshText}>Tải lại trạng thái đơn</Text>
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
  section: { backgroundColor: C.paper, borderRadius: radius.card, padding: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: C.primary, marginBottom: spacing.lg },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headingIcon: { width: 48, height: 48, borderRadius: radius.control, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' },
  headingCopy: { flex: 1, gap: spacing.xs },
  eyebrow: { color: C.green, fontSize: typography.caption.fontSize, fontWeight: '700', letterSpacing: 1 },
  description: { color: C.ink, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  checklist: { flexDirection: 'row', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: C.line },
  checkItem: { flex: 1, alignItems: 'center', gap: spacing.sm },
  stepCircle: { width: 28, height: 28, borderRadius: radius.control, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  doneCircle: { backgroundColor: C.primary, borderColor: C.primary },
  activeCircle: { backgroundColor: C.primary, borderColor: C.primary },
  stepNumber: { fontSize: typography.caption.fontSize, color: C.muted, fontWeight: '700' },
  checkLabel: { color: C.muted, fontSize: typography.caption.fontSize, textAlign: 'center' },
  lockedButton: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  lockHint: { color: C.muted, fontSize: typography.caption.fontSize, textAlign: 'center' },
  stepTitle: { fontSize: typography.section.fontSize, fontWeight: '700', color: C.ink },
  checkedBanner: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: C.amber, fontWeight: '600', backgroundColor: C.warningBg, padding: spacing.sm, borderRadius: radius.control },
  pendingHint: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: C.amber },
  metaText: { fontSize: typography.caption.fontSize, color: C.ink },
  savedText: { fontSize: typography.caption.fontSize, fontWeight: '700', color: C.green },
  refreshText: { paddingVertical: spacing.md, textAlign: 'center', fontSize: typography.caption.fontSize, fontWeight: '600', color: C.info },
  btnPrimary: { minHeight: componentSize.input, padding: spacing.md, gap: spacing.sm, borderRadius: radius.control, backgroundColor: C.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  btnDisabled: { opacity: 0.6 },
  btnText: { flexShrink: 1, textAlign: 'center', color: C.onPrimary, fontSize: typography.caption.fontSize, fontWeight: '700' },
});
