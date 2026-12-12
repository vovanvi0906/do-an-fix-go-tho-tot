import React, { useState } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useAppTheme } from '../../theme';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';

export function SearchField({ value, onChange, placeholder, accessibilityLabel, nativeID }) {
  const { colors: C } = useAppTheme();
  const [focused, setFocused] = useState(false);
  return <View nativeID={`${nativeID}-container`} style={{ flexDirection: 'row', alignItems: 'center',
    gap: spacing.sm, minHeight: componentSize.input, paddingLeft: spacing.lg,
    borderRadius: radius.control, borderWidth: focused ? componentSize.focus : componentSize.border,
    borderColor: focused ? C.focus : C.controlBorder, backgroundColor: C.surface }}>
    <Search size={iconSize.medium} color={C.textMuted} />
    <TextInput nativeID={nativeID} accessibilityLabel={accessibilityLabel} value={value} onChangeText={onChange}
      placeholder={placeholder} placeholderTextColor={C.textMuted} returnKeyType="search"
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ ...typography.body, flex: 1, minHeight: componentSize.input, color: C.text, paddingVertical: spacing.md }} />
    {value ? <Pressable nativeID={`${nativeID}-clear`} accessibilityRole="button" accessibilityLabel="Xóa từ khóa"
      onPress={() => onChange('')} style={({ pressed }) => ({ width: componentSize.touch,
        minHeight: componentSize.touch, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? C.brandTint : C.surface, borderRadius: radius.control })}>
      <X size={iconSize.medium} color={C.textSecondary} />
    </Pressable> : <View style={{ width: spacing.lg }} />}
  </View>;
}
