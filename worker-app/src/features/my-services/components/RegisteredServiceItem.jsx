import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Wrench, Pause, Play, RotateCcw } from 'lucide-react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';
import { ServiceStatusBadge } from './ServiceStatusBadge';

const fmt = (d) => (d ? new Date(d).toLocaleDateString('vi-VN') : '');

// Actions shown are exactly the ones the backend marked as allowed in `item.actions`.
export function RegisteredServiceItem({ item, busy, onDeactivate, onReactivate, onResubmit, compact }) {
  const { C } = useWorkerUI();
  const action = item.actions.deactivate ? ['Ngừng nhận', () => onDeactivate(item), C.muted]
    : item.actions.reactivate ? ['Kích hoạt lại', () => onReactivate(item), C.green]
      : item.actions.resubmit ? ['Đăng ký lại', () => onResubmit(item), C.green] : null;
  return (
    <View nativeID={`my-service-${item.id}`} style={compact ? { paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.sm } : { backgroundColor: C.paper, borderRadius: radius.card, borderWidth: 1, borderColor: C.line, padding: spacing.lg, gap: spacing.md }}>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View style={{ width: 40, height: 40, borderRadius: radius.control, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
          <Wrench size={20} color={C.green} />
        </View>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={{ fontSize: typography.body.fontSize, fontWeight: '700', color: C.ink }}>{item.serviceName}</Text>
          <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>{[item.category?.name, item.target?.name].filter(Boolean).join(' · ')}</Text>
          {item.basePrice !== undefined ? (
            <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '600', color: C.green }}>
              {item.basePrice != null ? `${Number(item.basePrice).toLocaleString('vi-VN')}đ / ${item.unit || 'lần'}` : 'Báo giá sau kiểm tra'}
            </Text>
          ) : null}
        </View>
      </View>
      {item.status === 'PENDING' ? <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>Gửi ngày {fmt(item.requestedAt)} · Đang chờ quản trị viên xét duyệt.</Text> : null}
      {item.status === 'REJECTED' && item.rejectionReason ? (
        <View style={{ padding: spacing.sm, borderRadius: radius.control, backgroundColor: C.errorBg }}>
          <Text style={{ fontSize: typography.caption.fontSize, color: C.ink }}>Lý do từ chối: {item.rejectionReason}</Text>
        </View>
      ) : null}
      {item.status === 'DISABLED' ? <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>Dịch vụ này hiện không còn được nền tảng cung cấp.</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.line, paddingTop: spacing.sm, gap: spacing.sm }}>
      <View style={{ flexShrink: 1 }}><ServiceStatusBadge status={item.status} /></View>
      {action ? (
        <TouchableOpacity nativeID={`my-service-action-${item.id}`} accessibilityRole="button" disabled={busy} onPress={action[1]}
          style={{ minHeight: componentSize.touch, paddingHorizontal: spacing.sm, flexDirection: 'row', gap: spacing.xs, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}>
          {busy ? <ActivityIndicator color={C.green} /> : <><Text style={{ fontSize: typography.caption.fontSize, fontWeight: '600', color: action[2] }}>{action[0]}</Text>{item.actions.deactivate ? <Pause size={14} color={action[2]} /> : item.actions.reactivate ? <Play size={14} color={action[2]} /> : <RotateCcw size={14} color={action[2]} />}</>}
        </TouchableOpacity>
      ) : null}
      </View>
    </View>
  );
}
