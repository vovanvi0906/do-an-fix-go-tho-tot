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
      <Text nativeID="worker-job-step" style={styles.stepTitle}>
        {step === 'FACE' ? 'Bước 1/3 — Xác minh khuôn mặt'
          : step === 'BEFORE' ? 'Bước 2/3 — Chụp ảnh BEFORE' : 'Bước 3/3 — Bắt đầu công việc'}
      </Text>
      {isFaceChecked ? (
        <Text nativeID="worker-face-countdown" style={styles.checkedBanner}>
          {`Đã check-in khuôn mặt thành công${remaining ? ` (còn ${remaining})` : ''}. Hãy chụp ảnh BEFORE và bấm Bắt đầu công việc trước khi hết hạn.`}
        </Text>
      ) : (
        <Text style={styles.pendingHint}>
          Mỗi lượt check-in có hiệu lực 5 phút để chụp ảnh BEFORE và bấm Bắt đầu công việc.
        </Text>
      )}
      {!isFaceChecked ? (
        <TouchableOpacity style={styles.btnPrimary} disabled={pending} onPress={onOpenFace} activeOpacity={0.8}>
          <Ionicons name="finger-print" size={18} color={C.onPrimary} style={{ marginRight: 6 }} />
          <Text style={styles.btnText}>CHECK-IN KHUÔN MẶT THỢ (AI FACE)</Text>
        </TouchableOpacity>
      ) : null}
      {faceError ? <Text accessibilityRole="alert" style={styles.metaText}>{faceError}</Text> : null}
      {blockers.map(code => <Text key={code} style={styles.metaText}>{FACE_BLOCKERS[code] || 'Điều kiện xác thực chưa sẵn sàng.'}</Text>)}
      <TouchableOpacity nativeID="worker-job-refresh" disabled={pending} onPress={reload}>
        <Text style={styles.refreshText}>Tải lại trạng thái đơn</Text>
      </TouchableOpacity>
      {isFaceChecked && !hasBefore ? (
        <BeforePhotoCapture key={`${userId}:${id}`} orderId={id} enabled={isFaceChecked && !pending}
          onSaved={reload} draft={draft} onRejected={rejectBefore} />
      ) : null}
      {hasBefore ? <Text style={styles.savedText}>Máy chủ đã lưu ảnh BEFORE.</Text> : null}
      <TouchableOpacity nativeID="worker-job-start-button" accessibilityRole="button"
        style={[styles.btnPrimary, (!isFaceChecked || !hasBefore || pending) && styles.btnDisabled]}
        disabled={pending || !isFaceChecked || !hasBefore} onPress={onStartWork}>
        <Text style={styles.btnText}>
          {!isFaceChecked ? 'CHỜ XÁC THỰC THEO ĐƠN' : !hasBefore ? 'CHỜ ẢNH BEFORE' : 'BẮT ĐẦU CÔNG VIỆC'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
  section: { backgroundColor: C.paper, borderRadius: 16, padding: 14, gap: 10, borderWidth: 1, borderColor: C.line, marginBottom: 12 },
  stepTitle: { fontSize: 15, fontWeight: '800', color: C.ink },
  checkedBanner: { fontSize: 13, lineHeight: 19, color: C.green, fontWeight: '600', backgroundColor: C.mint, padding: 10, borderRadius: 10 },
  pendingHint: { fontSize: 12.5, lineHeight: 18, color: C.amber },
  metaText: { fontSize: 13, color: C.ink },
  savedText: { fontSize: 13.5, fontWeight: '700', color: C.green },
  refreshText: { fontSize: 13, fontWeight: '600', color: C.info },
  btnPrimary: { height: 50, borderRadius: 14, backgroundColor: C.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: C.onPrimary, fontSize: 14, fontWeight: '800' },
});
