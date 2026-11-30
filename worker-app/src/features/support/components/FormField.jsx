import React from 'react';
import { View, Text } from 'react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function FormField({ label, required, error, hint, children, nativeID }) {
  const { C } = useSupportTheme();
  return (
    <View nativeID={nativeID} style={{ gap: 8 }}>
      <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>
        {label}{required ? <Text style={{ color: C.error }}> *</Text> : null}
      </Text>
      {children}
      {error ? <Text accessibilityRole="alert" style={{ fontSize: 12, color: C.error }}>{error}</Text>
        : hint ? <Text style={{ fontSize: 12, color: C.muted }}>{hint}</Text> : null}
    </View>
  );
}

export const inputStyle = (C, error, multiline) => ({
  minHeight: multiline ? 132 : 48, borderRadius: 12, borderWidth: 1, borderColor: error ? C.error : C.line,
  backgroundColor: C.paper, color: C.ink, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12,
  textAlignVertical: multiline ? 'top' : 'center',
});
