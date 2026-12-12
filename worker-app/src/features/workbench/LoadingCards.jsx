import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Briefcase } from 'lucide-react-native';
import { useWorkerUI } from './useWorkerUI';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';

export function LoadingCards() {
  const { C, u } = useWorkerUI();
  return (
    <View accessibilityLabel="Đang tải dữ liệu" style={{ gap: 14 }}>
      {[0, 1, 2].map((n) => (
        <View key={n} style={[u.card, { gap: 12 }]}>
          <View
            style={{
              width: "45%",
              height: 14,
              borderRadius: 5,
              backgroundColor: C.line,
            }}
          />
          <View
            style={{
              width: "80%",
              height: 10,
              borderRadius: 5,
              backgroundColor: C.input,
            }}
          />
        </View>
      ))}
    </View>
  );
}
