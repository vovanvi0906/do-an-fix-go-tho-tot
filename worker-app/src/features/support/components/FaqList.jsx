import { radius, spacing, typography } from '../../../theme/tokens';
import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { SearchX } from 'lucide-react-native';
import * as WorkerUI from '../../workbench/WorkerUI';
import { useSupportTheme } from '../hooks/useSupportTheme';
import { FaqItem } from './FaqItem';

export function FaqList({ items, query, onAction, onTicket }) {
  const { C } = useSupportTheme();
  const [openId, setOpenId] = useState(null);
  if (!items.length) {
    return (
      <WorkerUI.Empty icon={SearchX} title="Không tìm thấy câu hỏi phù hợp"
        description={`Không có kết quả cho "${query}". Thử từ khóa khác hoặc gửi yêu cầu hỗ trợ.`}
        action="Gửi yêu cầu hỗ trợ" onPress={() => onTicket(null)} />
    );
  }
  return (
    <View nativeID="help-faq-list" style={{ backgroundColor: C.paper, borderRadius: radius.card, borderWidth: 1, borderColor: C.line, paddingHorizontal: spacing.lg }}>
      {items.map((item, index) => (
        <FaqItem key={item.id} item={item} last={index === items.length - 1}
          expanded={openId === item.id} onToggle={(id) => setOpenId((cur) => (cur === id ? null : id))}
          onAction={onAction} onTicket={onTicket} />
      ))}
      {query ? <Text style={{ fontSize: typography.caption.fontSize, color: C.muted, paddingBottom: spacing.md }}>{items.length} kết quả</Text> : null}
    </View>
  );
}
