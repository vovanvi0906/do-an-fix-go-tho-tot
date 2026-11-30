import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { HELP_TOPICS } from '../constants/categories';
import { useSupportTheme } from '../hooks/useSupportTheme';

// Tapping a topic filters the FAQ list; tapping again clears the filter.
export function SupportTopicGrid({ selected, onSelect }) {
  const { C } = useSupportTheme();
  return (
    <View nativeID="help-topic-grid" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {HELP_TOPICS.map(({ key, topic, short, icon: Icon }) => {
        const active = selected === topic;
        return (
          <TouchableOpacity
            key={key}
            nativeID={`help-topic-${topic.toLowerCase()}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(active ? null : topic)}
            style={{ width: '31%', flexGrow: 1, minHeight: 88, alignItems: 'center', justifyContent: 'center', gap: 8,
              borderRadius: 14, borderWidth: 1, padding: 10,
              borderColor: active ? C.green : C.line, backgroundColor: active ? C.mint : C.paper }}
          >
            <Icon size={22} color={C.green} />
            <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: C.ink }}>{short}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
