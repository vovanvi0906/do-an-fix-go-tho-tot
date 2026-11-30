import React from 'react';
import { View, Text } from 'react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';

const ITEMS = [
  ['ACTIVE', 'Đang hoạt động'], ['PENDING', 'Chờ duyệt'], ['REJECTED', 'Bị từ chối'], ['INACTIVE', 'Ngừng nhận'],
];

export function ServiceOverview({ summary }) {
  const { C } = useWorkerUI();
  return (
    <View nativeID="my-services-overview" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {ITEMS.map(([key, label]) => (
        <View key={key} style={{ flexGrow: 1, flexBasis: '46%', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, gap: 4 }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: key === 'ACTIVE' ? C.green : C.ink }}>
            {(summary?.[key] ?? 0) + (key === 'INACTIVE' ? summary?.DISABLED ?? 0 : 0)}
          </Text>
          <Text numberOfLines={2} style={{ fontSize: 12, color: C.muted }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}
