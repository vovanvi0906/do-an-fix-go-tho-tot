import React from 'react';
import { View, Text } from 'react-native';
import { TICKET_STATUS } from '../constants/statuses';
import { toneColors, useSupportTheme } from '../hooks/useSupportTheme';

export function StatusBadge({ status }) {
  const { C } = useSupportTheme();
  const meta = TICKET_STATUS[status] || { label: status, tone: 'muted' };
  const { fg, bg } = toneColors(C, meta.tone);
  return (
    <View accessibilityLabel={`Trạng thái: ${meta.label}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: bg }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      <Text style={{ fontSize: 12, fontWeight: '700', color: fg }}>{meta.label}</Text>
    </View>
  );
}
