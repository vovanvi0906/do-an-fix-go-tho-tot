import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text } from 'react-native';
import { SendHorizontal } from 'lucide-react-native';
import { SUPPORT_LIMITS } from '../constants/statuses';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function ReplyInput({ onSend, disabled, disabledReason }) {
  const { C } = useSupportTheme();
  const [text, setText] = useState('');
  if (disabled) {
    return <Text nativeID="support-reply-disabled" style={{ fontSize: 13, color: C.muted, textAlign: 'center', padding: 12 }}>{disabledReason}</Text>;
  }
  const submit = () => { if (onSend(text)) setText(''); };
  return (
    <View nativeID="support-reply-bar" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
      <TextInput nativeID="input-support-reply" value={text} onChangeText={setText} multiline maxLength={SUPPORT_LIMITS.messageMax}
        placeholder="Gửi thêm thông tin cho FixGo…" placeholderTextColor={C.muted} accessibilityLabel="Nội dung phản hồi"
        style={{ flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper,
          color: C.ink, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12 }} />
      <TouchableOpacity nativeID="btn-send-support-reply" accessibilityRole="button" accessibilityLabel="Gửi phản hồi"
        disabled={!text.trim()} onPress={submit}
        style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.green, opacity: text.trim() ? 1 : 0.45 }}>
        <SendHorizontal size={20} color={C.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}
