import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Briefcase } from 'lucide-react-native';
import { useWorkerUI } from './useWorkerUI';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';

export function Card({ children, style, nativeID }) {
  const { C, u } = useWorkerUI();
  return (
    <View nativeID={nativeID} style={[u.card, style]}>
      {children}
    </View>
  );
}
