import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { HELP_TOPICS } from '../constants/categories';
import { useSupportTheme } from '../hooks/useSupportTheme';

// Tapping a topic filters the FAQ list; tapping again clears the filter.
export function SupportTopicGrid({ selected, onSelect }) {
  const { C } = useSupportTheme();
  return (
    <View nativeID="help-topic-grid" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {HELP_TOPICS.map(({ key, topic, short, icon: Icon }) => {
        const active = selected === topic;
        return (
          <TouchableOpacity
            key={key}
            nativeID={`help-topic-${topic.toLowerCase()}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(active ? null : topic)}
            style={{ width: '31%', flexGrow: 1, minHeight: 88, alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
              borderRadius: radius.control, borderWidth: 1, padding: spacing.sm,
              borderColor: active ? C.green : C.line, backgroundColor: active ? C.mint : C.paper }}
          >
            <Icon size={22} color={C.green} />
            <Text numberOfLines={1} style={{ fontSize: typography.caption.fontSize, fontWeight: '600', color: C.ink }}>{short}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
