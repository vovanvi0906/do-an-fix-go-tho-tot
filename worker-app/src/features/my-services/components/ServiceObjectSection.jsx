import { componentSize, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';
import { ServiceCheckboxItem } from './ServiceCheckboxItem';

export function ServiceObjectSection({ group, expanded, onToggleSection, selected, onToggle, disabled, idPrefix }) {
  const { C } = useWorkerUI();
  const count = group.services.filter((s) => selected.includes(s.id)).length;
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: C.line }}>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded }} onPress={onToggleSection}
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: componentSize.touch, gap: spacing.sm }}>
        <Text style={{ flex: 1, fontSize: typography.body.fontSize, fontWeight: '600', color: C.ink }}>{group.target.name}</Text>
        <Text style={{ fontSize: typography.caption.fontSize, color: count ? C.green : C.muted }}>{count ? `Đã chọn ${count}/` : ''}{group.services.length}</Text>
        {expanded ? <ChevronUp size={18} color={C.muted} /> : <ChevronDown size={18} color={C.muted} />}
      </TouchableOpacity>
      {expanded ? group.services.map((s) => (
        <ServiceCheckboxItem key={s.id} nativeID={`${idPrefix}-${s.id}`} service={s} checked={selected.includes(s.id)} onToggle={onToggle} disabled={disabled} />
      )) : null}
    </View>
  );
}
