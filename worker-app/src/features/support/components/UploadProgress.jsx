import { spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text } from 'react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function UploadProgress({ visible, progress }) {
  const { C } = useSupportTheme();
  if (!visible) return null;
  const pct = Math.round((progress || 0) * 100);
  return (
    <View nativeID="support-upload-progress" accessibilityLabel={`Đang tải ảnh ${pct}%`} style={{ gap: spacing.xs }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 6, backgroundColor: C.green }} />
      </View>
      <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>{pct < 100 ? `Đang tải ảnh lên… ${pct}%` : 'Đang xử lý trên máy chủ…'}</Text>
    </View>
  );
}
