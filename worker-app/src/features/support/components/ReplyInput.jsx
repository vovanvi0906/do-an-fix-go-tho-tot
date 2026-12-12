import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text } from 'react-native';
import { SendHorizontal } from 'lucide-react-native';
import { SUPPORT_LIMITS } from '../constants/statuses';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function ReplyInput({ onSend, disabled, disabledReason }) {
  const { C } = useSupportTheme();
  const [text, setText] = useState('');
  if (disabled) {
    return <Text nativeID="support-reply-disabled" style={{ fontSize: typography.caption.fontSize, color: C.muted, textAlign: 'center', padding: spacing.md }}>{disabledReason}</Text>;
  }
  const submit = () => { if (onSend(text)) setText(''); };
  return (
    <View nativeID="support-reply-bar" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
      <TextInput nativeID="input-support-reply" value={text} onChangeText={setText} multiline maxLength={SUPPORT_LIMITS.messageMax}
        placeholder="Gửi thêm thông tin cho FixGo…" placeholderTextColor={C.muted} accessibilityLabel="Nội dung phản hồi"
        style={{ flex: 1, minHeight: componentSize.touch, maxHeight: 120, borderRadius: radius.control, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper,
          color: C.ink, fontSize: typography.body.fontSize, paddingHorizontal: spacing.md, paddingVertical: spacing.md }} />
      <TouchableOpacity nativeID="btn-send-support-reply" accessibilityRole="button" accessibilityLabel="Gửi phản hồi"
        disabled={!text.trim()} onPress={submit}
        style={{ width: 48, height: 48, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', backgroundColor: C.green, opacity: text.trim() ? 1 : 0.45 }}>
        <SendHorizontal size={20} color={C.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}
