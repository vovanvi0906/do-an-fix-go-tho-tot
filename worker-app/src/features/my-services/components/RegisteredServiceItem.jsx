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
    <View nativeID={`my-service-${item.id}`} style={compact ? { paddingHorizontal: 14, paddingVertical: 12, gap: 8 } : { backgroundColor: C.paper, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
          <Wrench size={20} color={C.green} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{item.serviceName}</Text>
          <Text style={{ fontSize: 13, color: C.muted }}>{[item.category?.name, item.target?.name].filter(Boolean).join(' · ')}</Text>
          {item.basePrice !== undefined ? (
            <Text style={{ fontSize: 13, fontWeight: '600', color: C.green }}>
              {item.basePrice != null ? `${Number(item.basePrice).toLocaleString('vi-VN')}đ / ${item.unit || 'lần'}` : 'Báo giá sau kiểm tra'}
            </Text>
          ) : null}
        </View>
      </View>
      {item.status === 'PENDING' ? <Text style={{ fontSize: 13, color: C.muted }}>Gửi ngày {fmt(item.requestedAt)} · Đang chờ quản trị viên xét duyệt.</Text> : null}
      {item.status === 'REJECTED' && item.rejectionReason ? (
        <View style={{ padding: 10, borderRadius: 10, backgroundColor: C.errorBg }}>
          <Text style={{ fontSize: 13, color: C.ink }}>Lý do từ chối: {item.rejectionReason}</Text>
        </View>
      ) : null}
      {item.status === 'DISABLED' ? <Text style={{ fontSize: 13, color: C.muted }}>Dịch vụ này hiện không còn được nền tảng cung cấp.</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, gap: 8 }}>
      <View style={{ flexShrink: 1 }}><ServiceStatusBadge status={item.status} /></View>
      {action ? (
        <TouchableOpacity nativeID={`my-service-action-${item.id}`} accessibilityRole="button" disabled={busy} onPress={action[1]}
          style={{ minHeight: 44, paddingHorizontal: 10, flexDirection: 'row', gap: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}>
          {busy ? <ActivityIndicator color={C.green} /> : <><Text style={{ fontSize: 13, fontWeight: '600', color: action[2] }}>{action[0]}</Text>{item.actions.deactivate ? <Pause size={14} color={action[2]} /> : item.actions.reactivate ? <Play size={14} color={action[2]} /> : <RotateCcw size={14} color={action[2]} />}</>}
        </TouchableOpacity>
      ) : null}
      </View>
    </View>
  );
}
