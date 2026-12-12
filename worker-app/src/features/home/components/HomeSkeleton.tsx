import React from 'react';
import { View } from 'react-native';
import { useAppTheme } from '../../../theme';
import { radius, spacing } from '../../../theme/tokens';
import { Skeleton } from '../../../components/feedback';
export default function HomeSkeleton() {
  const { colors: C } = useAppTheme();
  return <View accessibilityLabel="Đang tải trang chủ" accessibilityState={{ busy: true }}
    style={{ padding: spacing.lg, gap: spacing.section, backgroundColor: C.canvas }}>
    <Skeleton width="45%" height={spacing.section} />
    <Skeleton height={spacing.touch} />
    <Skeleton height={128} style={{ borderRadius: radius.card }} />
    <Skeleton width="55%" height={spacing.section} />
    <View style={{ flexDirection: 'row', gap: spacing.md }}>
      {[0, 1, 2, 3].map(key => <View key={key} style={{ flex: 1, gap: spacing.sm }}>
        <Skeleton height={64} /><Skeleton height={spacing.lg} />
      </View>)}
    </View>
    <Skeleton width="55%" height={spacing.section} />
    <Skeleton height={128} style={{ borderRadius: radius.card }} />
  </View>;
}
