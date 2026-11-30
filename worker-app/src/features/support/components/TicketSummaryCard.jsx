import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Briefcase } from 'lucide-react-native';
import { categoryMeta } from '../constants/categories';
import { useSupportTheme } from '../hooks/useSupportTheme';
import { formatSupportTime } from '../utils/formatSupportTime';
import { StatusBadge } from './StatusBadge';
import { AttachmentGallery } from './AttachmentGallery';

export function TicketSummaryCard({ ticket, onOpenOrder }) {
  const { C } = useSupportTheme();
  const category = categoryMeta(ticket.category);
  return (
    <View nativeID="support-ticket-info" style={{ backgroundColor: C.paper, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text selectable style={{ fontSize: 13, fontWeight: '800', letterSpacing: 0.5, color: C.muted }}>{ticket.ticketCode}</Text>
        <StatusBadge status={ticket.status} />
      </View>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>{ticket.subject}</Text>
      <Text style={{ fontSize: 13, color: C.muted }}>{category.label} · Gửi lúc {formatSupportTime(ticket.createdAt)}</Text>
      {ticket.order ? (
        <TouchableOpacity nativeID="support-ticket-related-order" accessibilityRole="button" onPress={() => onOpenOrder(ticket.order.id)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, minHeight: 48, borderRadius: 12, backgroundColor: C.mint }}>
          <Briefcase size={18} color={C.green} />
          <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: C.green }}>
            Đơn {ticket.order.code}{ticket.order.serviceName ? ` · ${ticket.order.serviceName}` : ''}
          </Text>
        </TouchableOpacity>
      ) : null}
      <Text selectable style={{ fontSize: 15, lineHeight: 22, color: C.ink }}>{ticket.description}</Text>
      <AttachmentGallery attachments={ticket.attachments} />
    </View>
  );
}
