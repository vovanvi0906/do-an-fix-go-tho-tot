import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text } from 'react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';

const ITEMS = [
  ['ACTIVE', 'Đang hoạt động'], ['PENDING', 'Chờ duyệt'], ['REJECTED', 'Bị từ chối'], ['INACTIVE', 'Ngừng nhận'],
];

export function ServiceOverview({ summary }) {
  const { C } = useWorkerUI();
  return (
    <View nativeID="my-services-overview" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {ITEMS.map(([key, label]) => (
        <View key={key} style={{ flexGrow: 1, flexBasis: '46%', padding: spacing.md, borderRadius: radius.card, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, gap: spacing.xs }}>
          <Text style={{ fontSize: typography.title.fontSize, fontWeight: '700', color: key === 'ACTIVE' ? C.green : C.ink }}>
            {(summary?.[key] ?? 0) + (key === 'INACTIVE' ? summary?.DISABLED ?? 0 : 0)}
          </Text>
          <Text numberOfLines={2} style={{ fontSize: typography.caption.fontSize, color: C.muted }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}
