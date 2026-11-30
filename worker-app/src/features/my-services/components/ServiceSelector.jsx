import React, { useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';
import { buildServiceTree } from '../utils/buildServiceTree';
import { ServiceObjectSection } from './ServiceObjectSection';

// Shared by the initial application (WorkerApprovalForm) and additional registration.
// Pure presentation: submit behaviour belongs to the caller.
export function ServiceSelector({ services, selected, onToggle, disabled, idPrefix = 'service', expandAll = false }) {
  const { C } = useWorkerUI();
  const tree = useMemo(() => buildServiceTree(services), [services]);
  const [open, setOpen] = useState({});
  const autoOpen = expandAll || services.length <= 15;
  if (!services.length) return null;
  return (
    <View nativeID={`${idPrefix}-selector`} style={{ gap: 12 }}>
      {tree.map(({ category, targets }) => (
        <View key={category.id} style={{ backgroundColor: C.paper, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingTop: 12 }}>
          <Text accessibilityRole="header" style={{ fontSize: 16, fontWeight: '700', color: C.ink, paddingBottom: 8 }}>{category.name}</Text>
          {targets.map((group) => {
            const key = `${category.id}:${group.target.id}`;
            const expanded = open[key] ?? autoOpen;
            return (
              <ServiceObjectSection key={key} group={group} expanded={expanded} selected={selected} onToggle={onToggle}
                disabled={disabled} idPrefix={idPrefix} onToggleSection={() => setOpen((o) => ({ ...o, [key]: !expanded }))} />
            );
          })}
        </View>
      ))}
    </View>
  );
}
