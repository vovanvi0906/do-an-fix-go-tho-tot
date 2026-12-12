import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text } from 'react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function FormField({ label, required, error, hint, children, nativeID }) {
  const { C } = useSupportTheme();
  return (
    <View nativeID={nativeID} style={{ gap: spacing.sm }}>
      <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: C.ink }}>
        {label}{required ? <Text style={{ color: C.error }}> *</Text> : null}
      </Text>
      {children}
      {error ? <Text accessibilityRole="alert" style={{ fontSize: typography.caption.fontSize, color: C.error }}>{error}</Text>
        : hint ? <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>{hint}</Text> : null}
    </View>
  );
}

export const inputStyle = (C, error, multiline) => ({
  minHeight: multiline ? 132 : componentSize.input, borderRadius: radius.control, borderWidth: 1, borderColor: error ? C.danger : C.controlBorder,
  backgroundColor: C.paper, color: C.ink, fontSize: typography.body.fontSize, paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
  textAlignVertical: multiline ? 'top' : 'center',
});
