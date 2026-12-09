import React from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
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
  card: { backgroundColor: C.paper, borderRadius: 16, padding: 24, gap: 14, borderWidth: 1, borderColor: C.line },
  badge: { alignSelf: 'flex-start', backgroundColor: C.mint, color: C.green, fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeWarn: { backgroundColor: C.warningBg, color: C.amber },
  title: { fontSize: 22, fontWeight: '700', color: C.ink },
  message: { fontSize: 14, color: C.muted, lineHeight: 20 },
  blocker: { fontSize: 12, color: C.amber, lineHeight: 18 },
  primary: { backgroundColor: C.primary, paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  primaryText: { color: C.onPrimary, fontSize: 15, fontWeight: '700' },
  danger: { backgroundColor: C.errorBg, borderColor: C.line, borderWidth: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  dangerText: { color: C.error, fontSize: 14, fontWeight: '700' },
});
