import { getOrderStatusDisplay } from '../../../utils/orderStatusDisplay';
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AfterPhotoCapture } from './AfterPhotoCapture';
import { useAppTheme } from '../../../theme';

export function getWorkStart(order) {
  const recorded = Date.parse(order?.startedAt);
  if (Number.isFinite(recorded)) return recorded;
  const starts = (order?.statusHistory || []).filter(item => item.status === 'IN_PROGRESS')
    .map(item => Date.parse(item.createdAt)).filter(Number.isFinite);
  return starts.length ? Math.min(...starts) : null;
}

export function getWorkEnd(order) {
  const start = getWorkStart(order);
  const stops = (order?.statusHistory || []).filter(item => ['AWAITING_ACCEPTANCE', 'AWAITING_CONFIRMATION'].includes(item.status))
    .map(item => Date.parse(item.createdAt)).filter(value => Number.isFinite(value) && (start === null || value >= start));
  return stops.length ? Math.min(...stops) : null;
}

export function formatWorkElapsed(start, now) {
  if (start === null || now === null) return '—';
  const seconds = Math.max(0, Math.floor((now - start) / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}

export function WorkTimerSection({ order, now, pending, onFinish, onGoHome }) {
  const { colors: C } = useAppTheme();
  const start = getWorkStart(order);
  const end = getWorkEnd(order);
  const active = order.status === 'IN_PROGRESS';
  const [finishing, setFinishing] = React.useState(false);
  const hasAfter = start !== null && order.images?.some(image => image.type === 'AFTER' && Date.parse(image.uploadedAt) >= start);
  const styles = React.useMemo(() => createStyles(C), [C]);
  return <View nativeID="worker-work-timer" style={styles.card}>
    <View style={styles.row}>
      <Ionicons name="time-outline" size={24} color={C.green} />
      <Text style={styles.title}>{active ? 'Đang thực hiện công việc.' : 'Đã kết thúc công việc'}</Text>
    </View>
    {!active ? <Text style={styles.statusBadge}>{getOrderStatusDisplay(order.status).label}</Text> : null}
    <Text style={styles.label}>THỜI GIAN ĐÃ LÀM</Text>
    <Text nativeID="worker-work-elapsed" accessibilityLabel="Thời gian đã làm" style={[styles.clock, !active && { fontSize: typography.display.fontSize }]}>{formatWorkElapsed(start, active ? now : end)}</Text>
    <Text style={styles.description}>{!active ? (end === null ? 'Chưa tải được mốc kết thúc công việc.' : 'Đồng hồ đã dừng. Thời gian chờ khách nghiệm thu không được tính.') : start === null
      ? 'Chưa tải được thời điểm bắt đầu. Thử tải lại đơn để cập nhật thời gian.'
      : `Đã bắt đầu lúc ${new Date(start).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}. Thời gian đang được ghi nhận.`}</Text>
    {active ? <>
      {finishing && !hasAfter ? <>
        <Text style={styles.hintText}>Chụp kết quả → Kiểm tra ảnh → Gửi nghiệm thu. Đồng hồ dừng khi gửi thành công.</Text>
        <AfterPhotoCapture autoOpen orderId={order.id} enabled={!pending} onSaved={onFinish} />
      </> : null}
      {hasAfter ? <Text style={styles.description}>Đã lưu ảnh sau khi làm. Sẵn sàng gửi khách nghiệm thu.</Text> : null}
      {!finishing || hasAfter ? <TouchableOpacity nativeID="worker-job-finish-button" accessibilityRole="button" disabled={pending}
        style={[styles.finishButton, pending && { opacity: 0.5 }]}
        onPress={() => hasAfter ? onFinish() : setFinishing(true)}>
        <Ionicons name="stop-circle-outline" size={22} color={C.onPrimary} />
        <Text style={styles.finishText}>{pending ? 'Đang gửi…' : hasAfter ? 'Dừng giờ & gửi nghiệm thu' : 'Kết thúc công việc'}</Text>
      </TouchableOpacity> : <TouchableOpacity accessibilityRole="button" disabled={pending} onPress={() => setFinishing(false)} style={styles.cancelButton}><Text style={styles.description}>Quay lại làm việc</Text></TouchableOpacity>}
    </> : <>
      <View style={styles.evidenceRow}>
        {['BEFORE', 'AFTER'].map(type => {
          const photo = [...(order.images || [])].reverse().find(image => image.type === type);
          return photo?.url ? <View key={type} style={styles.evidenceItem}>
            <Image source={{ uri: photo.url }} style={styles.evidenceImage} />
            <Text style={styles.evidenceLabel}>{type === 'BEFORE' ? 'Trước khi làm' : 'Sau khi làm'}</Text>
          </View> : null;
        })}
      </View>
      <Text style={styles.description}>
        {['COMPLETED', 'PAID'].includes(order.status)
          ? 'Khách đã nghiệm thu và đơn hàng đã hoàn tất.'
          : 'Kết quả đã gửi cho khách. Trạng thái sẽ cập nhật khi khách phản hồi.'}
      </Text>
      {['COMPLETED', 'PAID'].includes(order.status) && onGoHome ? (
        <TouchableOpacity nativeID="worker-order-go-home" accessibilityRole="button" onPress={onGoHome} style={styles.finishButton}>
          <Ionicons name="home-outline" size={20} color={C.onPrimary} />
          <Text style={styles.finishText}>Về trang chủ</Text>
        </TouchableOpacity>
      ) : null}
    </>}


  </View>;
}
const createStyles = C => StyleSheet.create({
  statusBadge: { alignSelf: 'center', backgroundColor: C.mint, color: C.green, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.card, fontSize: typography.caption.fontSize, fontWeight: '700' },
  evidenceRow: { flexDirection: 'row', gap: spacing.sm },
  evidenceItem: { flex: 1, gap: spacing.xs },
  evidenceImage: { width: '100%', aspectRatio: 1.15, borderRadius: radius.control, backgroundColor: C.bg },
  evidenceLabel: { color: C.muted, textAlign: 'center', fontSize: typography.caption.fontSize },
  cancelButton: { minHeight: componentSize.touch, justifyContent: 'center' },
  finishButton: { minHeight: componentSize.input, padding: spacing.md, gap: spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: radius.control, backgroundColor: C.primary },
  finishText: { flexShrink: 1, color: C.onPrimary, fontSize: typography.body.fontSize, fontWeight: '700', textAlign: 'center' },
  card: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.primary, borderRadius: radius.card, padding: spacing.lg, marginBottom: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, color: C.green, fontWeight: '700', fontSize: typography.body.fontSize },
  label: { color: C.muted, fontSize: typography.caption.fontSize, fontWeight: '700', letterSpacing: 1, textAlign: 'center', marginTop: spacing.sm },
  clock: { color: C.ink, fontSize: typography.display.fontSize, fontWeight: '700', fontVariant: ['tabular-nums'], textAlign: 'center' },
  description: { color: C.muted, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, textAlign: 'center' },
  hint: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.control, backgroundColor: C.mint },
  hintText: { color: C.ink, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
});
