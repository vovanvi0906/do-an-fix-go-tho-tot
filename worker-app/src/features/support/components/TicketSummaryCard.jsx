import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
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
    <View nativeID="support-ticket-info" style={{ backgroundColor: C.paper, borderRadius: radius.card, borderWidth: 1, borderColor: C.line, padding: spacing.lg, gap: spacing.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text selectable style={{ fontSize: typography.caption.fontSize, fontWeight: '700', letterSpacing: 0.5, color: C.muted }}>{ticket.ticketCode}</Text>
        <StatusBadge status={ticket.status} />
      </View>
      <Text accessibilityRole="header" style={{ fontSize: typography.section.fontSize, fontWeight: '700', color: C.ink }}>{ticket.subject}</Text>
      <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>{category.label} · Gửi lúc {formatSupportTime(ticket.createdAt)}</Text>
      {ticket.order ? (
        <TouchableOpacity nativeID="support-ticket-related-order" accessibilityRole="button" onPress={() => onOpenOrder(ticket.order.id)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, minHeight: componentSize.touch, borderRadius: radius.control, backgroundColor: C.mint }}>
          <Briefcase size={18} color={C.green} />
          <Text style={{ flex: 1, fontSize: typography.caption.fontSize, fontWeight: '600', color: C.green }}>
            Đơn {ticket.order.code}{ticket.order.serviceName ? ` · ${ticket.order.serviceName}` : ''}
          </Text>
        </TouchableOpacity>
      ) : null}
      <Text selectable style={{ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: C.ink }}>{ticket.description}</Text>
      <AttachmentGallery attachments={ticket.attachments} />
    </View>
  );
}
