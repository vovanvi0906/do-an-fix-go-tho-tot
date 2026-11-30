import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { ChevronDown, ChevronUp, ArrowRight, Send } from 'lucide-react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';

function LinkButton({ icon: Icon, label, onPress, id, C }) {
  return (
    <TouchableOpacity nativeID={id} accessibilityRole="button" onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 10, backgroundColor: C.mint }}>
      <Icon size={16} color={C.green} />
      <Text style={{ fontSize: 13, fontWeight: '700', color: C.green }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function FaqItem({ item, expanded, onToggle, onAction, onTicket, last }) {
  const { C } = useSupportTheme();
  return (
    <View nativeID={`faq-item-${item.id}`} style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }}>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => onToggle(item.id)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, minHeight: 52 }}>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.ink, lineHeight: 21 }}>{item.question}</Text>
        {expanded ? <ChevronUp size={20} color={C.muted} /> : <ChevronDown size={20} color={C.muted} />}
      </TouchableOpacity>
      {expanded ? (
        <View style={{ paddingBottom: 14, gap: 12 }}>
          <Text style={{ fontSize: 14, lineHeight: 21, color: C.muted }}>{item.answer}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {item.action ? <LinkButton C={C} id={`faq-action-${item.id}`} icon={ArrowRight} label={item.action.label} onPress={() => onAction(item.action)} /> : null}
            {item.ticketCategory ? <LinkButton C={C} id={`faq-ticket-${item.id}`} icon={Send} label="Gửi yêu cầu hỗ trợ" onPress={() => onTicket(item.ticketCategory)} /> : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}
