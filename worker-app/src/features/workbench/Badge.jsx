import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Briefcase } from 'lucide-react-native';
import { useWorkerUI } from './useWorkerUI';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';

export function Badge({ children, tone = 'green' }) {
  const { C, u } = useWorkerUI();
  const semantic = tone === 'green' ? 'success' : tone === 'amber' ? 'warning' : tone;
  const tones = { info: [C.info, C.infoBg], warning: [C.warning, C.warningBg],
    success: [C.success, C.successBg], danger: [C.danger, C.dangerBg], neutral: [C.textSecondary, C.disabledBg] };
  const [color, backgroundColor] = tones[semantic] || tones.neutral;
  return <View style={[u.badge, { backgroundColor }]}>
    <Text style={[typography.caption, { color, fontWeight: '600', flexShrink: 1 }]}>{children}</Text>
  </View>;
}

