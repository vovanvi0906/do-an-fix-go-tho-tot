import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Briefcase } from 'lucide-react-native';
import { useWorkerUI } from './useWorkerUI';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';

export function Heading({ eyebrow = "FIXGO PARTNER", title, subtitle, right }) {
  const { C, u } = useWorkerUI();
  return (
    <View style={u.heading}>
      <View style={{ flex: 1, gap: spacing.sm }}>
        <Text style={u.eyebrow}>{eyebrow}</Text>
        <Text accessibilityRole="header" style={u.title}>
          {title}
        </Text>
        {subtitle ? <Text style={u.body}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}
