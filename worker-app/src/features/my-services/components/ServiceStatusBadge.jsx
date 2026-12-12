import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text } from 'react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';
import { SERVICE_STATUS } from '../constants/serviceStatus';

const TONES = (C) => ({
  green: [C.success, C.successBg], amber: [C.amber, C.warningBg], error: [C.error, C.errorBg], muted: [C.muted, C.input],
});

// Colour + text label (never colour alone).
export function ServiceStatusBadge({ status }) {
  const { C } = useWorkerUI();
  const meta = SERVICE_STATUS[status] || { label: status, tone: 'muted' };
  const [fg, bg] = TONES(C)[meta.tone];
  return (
    <View accessibilityLabel={`Trạng thái: ${meta.label}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, backgroundColor: bg }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: fg }}>{meta.label}</Text>
    </View>
  );
}
