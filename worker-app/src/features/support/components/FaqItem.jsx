import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { ChevronDown, ChevronUp, ArrowRight, Send } from 'lucide-react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';

function LinkButton({ icon: Icon, label, onPress, id, C }) {
  return (
    <TouchableOpacity nativeID={id} accessibilityRole="button" onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 40, paddingHorizontal: spacing.md, borderRadius: radius.control, backgroundColor: C.mint }}>
      <Icon size={16} color={C.green} />
      <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: C.green }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function FaqItem({ item, expanded, onToggle, onAction, onTicket, last }) {
  const { C } = useSupportTheme();
  return (
    <View nativeID={`faq-item-${item.id}`} style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }}>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => onToggle(item.id)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, minHeight: componentSize.input }}>
        <Text style={{ flex: 1, fontSize: typography.body.fontSize, fontWeight: '600', color: C.ink, lineHeight: typography.caption.lineHeight }}>{item.question}</Text>
        {expanded ? <ChevronUp size={20} color={C.muted} /> : <ChevronDown size={20} color={C.muted} />}
      </TouchableOpacity>
      {expanded ? (
        <View style={{ paddingBottom: spacing.md, gap: spacing.md }}>
          <Text style={{ fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: C.muted }}>{item.answer}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {item.action ? <LinkButton C={C} id={`faq-action-${item.id}`} icon={ArrowRight} label={item.action.label} onPress={() => onAction(item.action)} /> : null}
            {item.ticketCategory ? <LinkButton C={C} id={`faq-ticket-${item.id}`} icon={Send} label="Gửi yêu cầu hỗ trợ" onPress={() => onTicket(item.ticketCategory)} /> : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}
