import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { useAppTheme } from '../../../theme';
import { FACE_BLOCKERS } from '../utils/faceStatus';

// Enrolled ≠ verified: a template exists, but each job still needs its own scan on site.
export function FaceEnrolledCard({ status, busy, backLabel, onBack, onWithdraw, onRefresh }) {
  const { colors: C } = useAppTheme();
  const s = React.useMemo(() => createStyles(C), [C]);
  const blockers = status?.blockers || [];
  const pending = status?.enrollmentStatus === 'PENDING_IDENTITY_REVIEW';
  const usable = !pending && !status?.consentRequired && blockers.length === 0;
  const confirmWithdraw = () => Alert.alert(
    'Thu hồi và xóa khuôn mặt?',
    'Mẫu mã hóa sẽ bị xóa, phiên và bằng chứng xác thực bị vô hiệu hóa, và bạn sẽ được chuyển sang tạm nghỉ. Đăng ký lại cần đồng ý và quét mẫu mới.',
    [{ text: 'Hủy', style: 'cancel' }, { text: 'Thu hồi và xóa', style: 'destructive', onPress: onWithdraw }],
  );
  return (
    <View nativeID="face-enrolled-card" style={s.card}>
      <Text style={[s.badge, !usable && s.badgeWarn]}>{pending ? 'CHỜ ĐỐI CHIẾU DANH TÍNH' : usable ? '✓ ĐÃ ĐĂNG KÝ' : 'CẦN KIỂM TRA'}</Text>
      <Text accessibilityRole="header" style={s.title}>{pending ? 'Mẫu đang chờ xác nhận' : 'Đã đăng ký khuôn mặt'}</Text>
      <Text style={s.message}>
        {pending
          ? status.reviewWindowExpired ? 'Lượt đăng ký đã hết thời gian đối chiếu. Thu hồi và xóa mẫu, sau đó đăng ký lại.' : status.reviewEvidenceMissing ? 'Mẫu này chưa có đủ ảnh để duyệt từ xa. Thu hồi và xóa mẫu, sau đó đăng ký lại kèm ảnh giấy tờ có chân dung.' : 'Admin sẽ đối chiếu ảnh khuôn mặt với ảnh giấy tờ đã gửi. Mẫu này chưa được dùng để xác thực theo đơn cho đến khi được duyệt.'
          : usable
          ? 'Mẫu khuôn mặt đã sẵn sàng. Mỗi công việc vẫn cần xác thực riêng khi bạn đã đến nơi.'
          : 'Mẫu đã lưu nhưng hiện chưa dùng được để xác thực:'}
      </Text>
      {usable ? null : blockers.map(code => (
        <Text key={code} nativeID={`face-blocker-${code.toLowerCase()}`} style={s.blocker}>
          {FACE_BLOCKERS[code] || 'Điều kiện xác thực chưa sẵn sàng.'}
        </Text>
      ))}
      {pending ? <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={onRefresh} style={s.primary}>
        <Text style={s.primaryText}>Kiểm tra kết quả đối chiếu</Text>
      </TouchableOpacity> : null}
      <TouchableOpacity accessibilityRole="button" onPress={onBack} style={s.primary}>
        <Text style={s.primaryText}>{backLabel}</Text>
      </TouchableOpacity>
      <TouchableOpacity nativeID="face-withdraw-button" accessibilityRole="button" disabled={busy}
        accessibilityState={{ disabled: !!busy }} onPress={confirmWithdraw} style={s.danger}>
        <Text style={s.dangerText}>Thu hồi đồng ý và xóa mẫu</Text>
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: radius.card, padding: spacing.section, gap: spacing.md, borderWidth: 1, borderColor: C.line },
  badge: { alignSelf: 'flex-start', backgroundColor: C.mint, color: C.green, fontSize: typography.caption.fontSize, fontWeight: '700', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill },
  badgeWarn: { backgroundColor: C.warningBg, color: C.amber },
  title: { fontSize: typography.title.fontSize, fontWeight: '700', color: C.ink },
  message: { fontSize: typography.caption.fontSize, color: C.muted, lineHeight: typography.caption.lineHeight },
  blocker: { fontSize: typography.caption.fontSize, color: C.amber, lineHeight: typography.caption.lineHeight },
  primary: { backgroundColor: C.primary, paddingVertical: spacing.lg, borderRadius: radius.control, alignItems: 'center' },
  primaryText: { color: C.onPrimary, fontSize: typography.body.fontSize, fontWeight: '700' },
  danger: { backgroundColor: C.errorBg, borderColor: C.line, borderWidth: 1, paddingVertical: spacing.md, borderRadius: radius.control, alignItems: 'center' },
  dangerText: { color: C.error, fontSize: typography.caption.fontSize, fontWeight: '700' },
});
