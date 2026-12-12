import { componentSize, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Check } from 'lucide-react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';
import { ServiceStatusBadge } from './ServiceStatusBadge';

// Already active/pending services are shown with their status and cannot be selected again.
export function ServiceCheckboxItem({ service, checked, onToggle, disabled, nativeID }) {
  const { C } = useWorkerUI();
  const locked = service.selectable === false;
  const off = disabled || locked;
  return (
    <TouchableOpacity nativeID={nativeID} accessibilityRole="checkbox" accessibilityLabel={service.name}
      accessibilityState={{ checked, disabled: off }} disabled={off} onPress={() => onToggle(service.id)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: componentSize.touch, paddingVertical: spacing.sm, opacity: locked ? 0.75 : 1 }}>
      <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
        borderColor: checked ? C.green : C.line, backgroundColor: checked ? C.green : 'transparent' }}>
        {checked ? <Check size={16} color={C.onPrimary || '#FFFFFF'} /> : null}
      </View>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text style={{ fontSize: typography.body.fontSize, color: C.ink }}>{service.name}</Text>
        {service.basePrice !== undefined ? (
          <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>
            {service.basePrice != null ? `${Number(service.basePrice).toLocaleString('vi-VN')}đ / ${service.unit || 'lần'}` : 'Báo giá sau kiểm tra'}
          </Text>
        ) : null}
        {service.registration ? <ServiceStatusBadge status={service.registration.status} /> : null}
      </View>
    </TouchableOpacity>
  );
}
