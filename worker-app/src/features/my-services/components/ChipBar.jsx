import React from 'react';
import { ScrollView, Text, TouchableOpacity } from 'react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';

// Horizontal single-select chips (status filter, category filter).
export function ChipBar({ items, value, onChange, idPrefix }) {
  const { C } = useWorkerUI();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {items.map((item) => {
        const selected = value === item.key;
        return (
          <TouchableOpacity key={String(item.key)} nativeID={`${idPrefix}-${item.key ?? 'all'}`} accessibilityRole="button"
            accessibilityState={{ selected }} onPress={() => onChange(item.key)}
            style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12, borderWidth: 1,
              backgroundColor: selected ? C.navy : C.paper, borderColor: selected ? C.navy : C.line }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: selected ? '#FFFFFF' : C.muted }}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
