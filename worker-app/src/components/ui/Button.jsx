import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAppTheme } from '../../theme';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';

export function Button({ children, onPress, variant = 'primary', secondary = false,
  disabled = false, loading = false, accessibilityLabel, nativeID, style, ...props }) {
  const { colors: C } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const blocked = disabled || loading;
  const kind = secondary ? 'secondary' : variant;
  const solid = kind === 'primary' || kind === 'danger';
  const foreground = blocked ? C.disabledText : solid ? C.onBrand : C.brand;
  const background = blocked ? C.disabledBg : kind === 'danger' ? C.danger : solid ? C.brand : C.surface;
  return <Pressable {...props} nativeID={nativeID} accessibilityRole="button"
    accessibilityLabel={accessibilityLabel || (typeof children === 'string' ? children : undefined)}
    accessibilityState={{ disabled: blocked, busy: loading }} disabled={blocked} onPress={onPress}
    onFocus={event => { setFocused(true); props.onFocus?.(event); }}
    onBlur={event => { setFocused(false); props.onBlur?.(event); }}
    style={({ pressed }) => [{ minHeight: componentSize.button, paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md, borderRadius: radius.control, borderWidth: componentSize.border,
      borderColor: focused ? C.focus : kind === 'secondary' ? C.controlBorder : background,
      backgroundColor: pressed && !blocked && kind === 'primary' ? C.brandPressed : background,
      alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm,
      ...(focused ? { borderWidth: componentSize.focus } : {}) },
      typeof style === 'function' ? style({ pressed }) : style]}>
    <Text style={[typography.label, { color: foreground, textAlign: 'center', flexShrink: 1 }]}>{children}</Text>
    {loading && <ActivityIndicator accessibilityElementsHidden importantForAccessibility="no" size={iconSize.small} color={foreground} />}
  </Pressable>;
}
