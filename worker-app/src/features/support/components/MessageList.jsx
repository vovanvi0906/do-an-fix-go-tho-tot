import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';
import { formatSupportTime } from '../utils/formatSupportTime';

function Bubble({ mine, name, body, meta, children, C, id }) {
  return (
    <View nativeID={id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '86%', gap: spacing.xs }}>
      <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: mine ? C.muted : C.green, textAlign: mine ? 'right' : 'left' }}>{name}</Text>
      <View style={{ padding: spacing.md, borderRadius: radius.control, backgroundColor: mine ? C.mint : C.paper, borderWidth: 1, borderColor: C.line }}>
        <Text selectable style={{ fontSize: typography.body.fontSize, lineHeight: typography.caption.lineHeight, color: C.ink }}>{body}</Text>
      </View>
      <Text style={{ fontSize: typography.caption.fontSize, color: C.muted, textAlign: mine ? 'right' : 'left' }}>{meta}</Text>
      {children}
    </View>
  );
}

export function MessageList({ messages, pending, onRetry, onDiscard }) {
  const { C } = useSupportTheme();
  if (!messages.length && !pending.length) {
    return <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>Chưa có phản hồi. FixGo sẽ phản hồi tại đây sau khi tiếp nhận yêu cầu.</Text>;
  }
  return (
    <View nativeID="support-message-list" style={{ gap: spacing.md }}>
      {messages.map((m) => (
        <Bubble key={m.id} id={`support-message-${m.id}`} C={C} mine={m.sender.isMine}
          name={m.sender.isMine ? 'Bạn' : m.sender.displayName} body={m.body} meta={formatSupportTime(m.createdAt)} />
      ))}
      {pending.map((p) => (
        <Bubble key={p.clientRequestId} id={`support-pending-${p.clientRequestId}`} C={C} mine name="Bạn" body={p.body}
          meta={p.state === 'sending' ? 'Đang gửi…' : `Gửi thất bại: ${p.error}`}>
          {p.state === 'failed' ? (
            <View style={{ flexDirection: 'row', gap: spacing.lg, alignSelf: 'flex-end' }}>
              <TouchableOpacity accessibilityRole="button" onPress={() => onDiscard(p)} hitSlop={8}><Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>Bỏ</Text></TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" onPress={() => onRetry(p)} hitSlop={8}><Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: C.green }}>Thử lại</Text></TouchableOpacity>
            </View>
          ) : null}
        </Bubble>
      ))}
    </View>
  );
}
