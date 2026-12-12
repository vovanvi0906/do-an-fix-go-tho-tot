import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { ScrollView, Text, TouchableOpacity } from 'react-native';
import { STATUS_FILTERS } from '../constants/statuses';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function StatusFilterBar({ value, onChange }) {
  const { C } = useSupportTheme();
  return (
    <ScrollView nativeID="support-status-filter" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {STATUS_FILTERS.map((f) => {
        const selected = value === f.key;
        return (
          <TouchableOpacity key={f.key} nativeID={`support-filter-${f.key.toLowerCase()}`} accessibilityRole="button"
            accessibilityState={{ selected }} onPress={() => onChange(f.key)}
            style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radius.control, borderWidth: 1,
              backgroundColor: selected ? C.navy : C.paper, borderColor: selected ? C.navy : C.line }}>
            <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '600', color: selected ? '#FFFFFF' : C.muted }}>{f.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
