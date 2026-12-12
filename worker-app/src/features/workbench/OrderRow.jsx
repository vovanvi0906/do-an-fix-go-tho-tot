import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Briefcase } from 'lucide-react-native';
import { useWorkerUI } from './useWorkerUI';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';
import { Badge } from './Badge';
import { money } from './formatMoney';
import { getOrderStatusDisplay } from '../../utils/orderStatusDisplay';

export function OrderRow({ order, onPress, showJobDetails = false }) {
  const { C, u } = useWorkerUI();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      style={[u.card, { gap: 14 }]}
    >
      <View style={u.heading}>
        <Text style={u.eyebrow}>#{order.id.slice(-6).toUpperCase()}</Text>
        <Badge tone={getOrderStatusDisplay(order.status).tone}>
          {getOrderStatusDisplay(order.status).label}
        </Badge>
      </View>
      <View style={u.heading}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={u.section}>
            {order.service?.name || order.category?.name || "Dịch vụ tại nhà"}
          </Text>
          {showJobDetails && <Text style={u.body}>Nhóm dịch vụ: {order.category?.name || order.service?.category?.name || "Chưa phân nhóm"}</Text>}
          {showJobDetails && order.createdAt && <Text style={u.body}>Ngày tạo: {new Date(order.createdAt).toLocaleString("vi-VN")}</Text>}
          <Text numberOfLines={2} style={u.body}>
            {order.addressText || "Xem địa chỉ trong chi tiết đơn"}
          </Text>
        </View>
        <ChevronRight size={20} color={C.green} />
      </View>
      <Text style={{ ...typography.section, color: C.ink, fontVariant: ["tabular-nums"] }}>
        {money(order.finalPrice ?? order.estimatedPrice)}
      </Text>
    </TouchableOpacity>
  );
}
