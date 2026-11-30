import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { categoryMeta } from '../constants/categories';
import { useSupportTheme } from '../hooks/useSupportTheme';
import { formatSupportTime } from '../utils/formatSupportTime';
import { StatusBadge } from './StatusBadge';

export function TicketCard({ ticket, onPress }) {
  const { C } = useSupportTheme();
  const category = categoryMeta(ticket.category);
  return (
    <TouchableOpacity nativeID={`support-ticket-card-${ticket.id}`} accessibilityRole="button"
      accessibilityLabel={`Yêu cầu ${ticket.ticketCode}: ${ticket.subject}`} onPress={onPress}
      style={{ backgroundColor: C.paper, borderRadius: 16, borderWidth: 1, borderColor: ticket.hasUnreadUpdate ? C.green : C.line, padding: 16, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', letterSpacing: 0.5, color: C.muted }}>{ticket.ticketCode}</Text>
          {ticket.hasUnreadUpdate ? <View accessibilityLabel="Có cập nhật mới" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.green }} /> : null}
        </View>
        <StatusBadge status={ticket.status} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={2} style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{ticket.subject}</Text>
          <Text style={{ fontSize: 13, color: C.muted }}>
            {category.label}{ticket.order ? ` · Đơn ${ticket.order.code}` : ''}
          </Text>
        </View>
        <ChevronRight size={20} color={C.muted} />
      </View>
      <Text style={{ fontSize: 12, color: C.muted }}>
        Tạo lúc {formatSupportTime(ticket.createdAt)} · Cập nhật {formatSupportTime(ticket.lastActivityAt)}
      </Text>
    </TouchableOpacity>
  );
}
