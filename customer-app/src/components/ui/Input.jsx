import React, { useId, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useAppTheme } from '../../theme';
import { componentSize, radius, spacing, typography } from '../../theme/tokens';

export function Input({ label, helper, error, required = false, editable = true, style,
  nativeID, accessibilityLabel, onFocus, onBlur, multiline = false, ...props }) {
  const { colors: C } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const generated = useId().replace(/:/g, '');
  const id = nativeID || `field-${generated}`;
  return <View nativeID={`${id}-field`} style={{ gap: spacing.sm }}>
    {label ? <Text nativeID={`${id}-label`} style={[typography.label, { color: C.text }]}>{label}{required ? ' *' : ''}</Text> : null}
    <TextInput {...props} nativeID={id} editable={editable} multiline={multiline}
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={error || helper} accessibilityState={{ disabled: !editable }}
      placeholderTextColor={C.textMuted}
      onFocus={event => { setFocused(true); onFocus?.(event); }}
      onBlur={event => { setFocused(false); onBlur?.(event); }}
      style={[typography.body, { minHeight: componentSize.input,
        borderWidth: focused ? componentSize.focus : componentSize.border,
        borderColor: error ? C.danger : focused ? C.focus : C.controlBorder,
        borderRadius: radius.control, paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
        backgroundColor: editable ? C.surface : C.disabledBg,
        color: editable ? C.text : C.disabledText, ...(multiline ? { textAlignVertical: 'top' } : {}) }, style]} />
    {error || helper ? <Text accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite"
      style={[typography.caption, { color: error ? C.danger : C.textSecondary }]}>{error || helper}</Text> : null}
  </View>;
}
