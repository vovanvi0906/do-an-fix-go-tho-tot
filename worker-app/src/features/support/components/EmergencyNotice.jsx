import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text } from 'react-native';
import { Siren } from 'lucide-react-native';
import { EMERGENCY_NOTICE } from '../data';
import { useSupportTheme } from '../hooks/useSupportTheme';

// Public emergency numbers only — FixGo has no hotline and none is invented here.
export function EmergencyNotice() {
  const { C } = useSupportTheme();
  return (
    <View nativeID="help-emergency-notice" accessibilityRole="alert"
      style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.control, backgroundColor: C.errorBg }}>
      <Siren size={22} color={C.error} />
      <Text style={{ flex: 1, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: C.ink }}>{EMERGENCY_NOTICE}</Text>
    </View>
  );
}
