import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Briefcase } from 'lucide-react-native';
import { useWorkerUI } from './useWorkerUI';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';

export function Row({
  icon: Icon = Briefcase,
  title,
  subtitle,
  onPress,
  tail,
}) {
  const { C, u } = useWorkerUI();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={!onPress}
      onPress={onPress}
      style={u.row}
    >
      <View style={u.icon}>
        <Icon size={21} color={C.green} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={u.rowTitle}>{title}</Text>
        {subtitle ? <Text style={u.body}>{subtitle}</Text> : null}
      </View>
      {tail || <ChevronRight size={18} color={C.muted} />}
    </TouchableOpacity>
  );
}
