import { spacing } from '../../../theme/tokens';
import React from 'react';
import { View } from 'react-native';
import { MessageSquarePlus, Inbox } from 'lucide-react-native';
import * as WorkerUI from '../../workbench/WorkerUI';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function SupportActionCard({ onCreate, onTickets }) {
  const { C } = useSupportTheme();
  return (
    <WorkerUI.Card nativeID="help-actions" style={{ paddingVertical: spacing.xs }}>
      <WorkerUI.Row icon={MessageSquarePlus} title="Gửi yêu cầu hỗ trợ" subtitle="Mô tả vấn đề, đính kèm ảnh nếu cần" onPress={onCreate} />
      <View style={{ height: 1, backgroundColor: C.line }} />
      <WorkerUI.Row icon={Inbox} title="Yêu cầu của tôi" subtitle="Theo dõi trạng thái và phản hồi" onPress={onTickets} />
    </WorkerUI.Card>
  );
}
