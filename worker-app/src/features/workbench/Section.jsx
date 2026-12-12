import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Briefcase } from 'lucide-react-native';
import { useWorkerUI } from './useWorkerUI';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';

export function Section({ title, action, onPress }) {
  const { C, u } = useWorkerUI();
  return (
    <View style={u.heading}>
      <Text style={u.section}>{title}</Text>
      {action ? (
        <TouchableOpacity accessibilityRole="button" onPress={onPress} style={{ minHeight: componentSize.touch, justifyContent: "center" }}>
          <Text style={{ color: C.green, ...typography.label }}>
            {action}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
