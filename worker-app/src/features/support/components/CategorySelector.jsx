import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { TICKET_CATEGORIES } from '../constants/categories';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function CategorySelector({ value, onChange, disabled }) {
  const { C } = useSupportTheme();
  return (
    <View nativeID="support-category-selector" accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {TICKET_CATEGORIES.map(({ key, label, icon: Icon }) => {
        const selected = value === key;
        return (
          <TouchableOpacity key={key} nativeID={`support-category-${key.toLowerCase()}`} disabled={disabled}
            accessibilityRole="radio" accessibilityState={{ selected, disabled }} onPress={() => onChange(key)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: componentSize.touch, paddingHorizontal: spacing.md, borderRadius: radius.control,
              borderWidth: 1, borderColor: selected ? C.green : C.line, backgroundColor: selected ? C.mint : C.paper }}>
            <Icon size={18} color={selected ? C.green : C.muted} />
            <Text style={{ fontSize: typography.caption.fontSize, fontWeight: selected ? '700' : '500', color: selected ? C.green : C.ink }}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
