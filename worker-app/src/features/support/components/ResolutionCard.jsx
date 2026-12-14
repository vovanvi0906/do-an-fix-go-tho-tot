import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text} from 'react-native';
import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { CircleCheckBig } from 'lucide-react-native';
import * as WorkerUI from '../../workbench/WorkerUI';
import { useSupportTheme } from '../hooks/useSupportTheme';
import { formatSupportTime } from '../utils/formatSupportTime';

export function ResolutionCard({ ticket, onClose, closing }) {
  const { C } = useSupportTheme();
  if (!ticket.resolutionNote) return null;
  const confirm = () => Alert.alert('Đóng yêu cầu?', 'Xác nhận vấn đề đã được giải quyết. Yêu cầu đã đóng không thể gửi thêm phản hồi.', [
    { text: 'Chưa', style: 'cancel' },
    { text: 'Đóng yêu cầu', onPress: onClose },
  ]);
  return (
    <View nativeID="support-resolution" style={{ padding: spacing.lg, gap: spacing.sm, borderRadius: radius.card, backgroundColor: C.mint }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
        <CircleCheckBig size={20} color={C.green} />
        <Text style={{ fontSize: typography.body.fontSize, fontWeight: '700', color: C.green }}>Kết quả giải quyết</Text>
      </View>
      <Text selectable style={{ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: C.ink }}>{ticket.resolutionNote}</Text>
      {ticket.resolvedAt ? <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>Cập nhật lúc {formatSupportTime(ticket.resolvedAt)}</Text> : null}
      {ticket.canClose ? <WorkerUI.Button disabled={closing} onPress={confirm}>{closing ? 'Đang đóng…' : 'Xác nhận đã giải quyết'}</WorkerUI.Button> : null}
    </View>
  );
}
