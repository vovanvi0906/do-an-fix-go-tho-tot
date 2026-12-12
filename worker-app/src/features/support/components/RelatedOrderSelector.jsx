import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, ActivityIndicator } from 'react-native';
import { Briefcase, ChevronDown, X } from 'lucide-react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';

function OrderLine({ order, C }) {
  return (
    <View style={{ flex: 1, gap: spacing.none }}>
      <Text style={{ fontSize: typography.body.fontSize, fontWeight: '700', color: C.ink }}>{order.code}</Text>
      <Text numberOfLines={1} style={{ fontSize: typography.caption.fontSize, color: C.muted }}>{order.serviceName}</Text>
    </View>
  );
}

export function RelatedOrderSelector({ orders, locked, disabled }) {
  const { C } = useSupportTheme();
  const [open, setOpen] = useState(false);
  const { selected, setSelected } = orders;
  const show = () => { setOpen(true); orders.loadOrders(); };
  return (
    <View style={{ gap: spacing.xs }}>
      <TouchableOpacity nativeID="support-order-selector" accessibilityRole="button" disabled={locked || disabled} onPress={show}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: componentSize.input, paddingHorizontal: spacing.md, borderRadius: radius.control, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper }}>
        <Briefcase size={20} color={C.green} />
        {selected ? <OrderLine order={selected} C={C} /> : <Text style={{ flex: 1, fontSize: typography.body.fontSize, color: C.muted }}>Không liên quan đến đơn nào</Text>}
        {!locked && selected ? (
          <TouchableOpacity accessibilityLabel="Bỏ chọn đơn" onPress={() => setSelected(null)} hitSlop={10}><X size={18} color={C.muted} /></TouchableOpacity>
        ) : !locked ? <ChevronDown size={18} color={C.muted} /> : null}
      </TouchableOpacity>
      {orders.error ? <Text style={{ fontSize: typography.caption.fontSize, color: C.error }}>{orders.error}</Text> : null}
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
          <View nativeID="modal-support-order-list" style={{ maxHeight: '75%', backgroundColor: C.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing.lg, gap: spacing.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: typography.section.fontSize, fontWeight: '700', color: C.ink }}>Chọn công việc liên quan</Text>
              <TouchableOpacity nativeID="btn-close-order-modal" accessibilityLabel="Đóng" onPress={() => setOpen(false)} hitSlop={10}><X size={22} color={C.ink} /></TouchableOpacity>
            </View>
            {orders.loading ? <ActivityIndicator color={C.green} /> : null}
            <FlatList data={orders.orders} keyExtractor={(o) => o.id}
              ListEmptyComponent={!orders.loading ? <Text style={{ color: C.muted, paddingVertical: spacing.lg }}>{orders.error || 'Bạn chưa có công việc nào.'}</Text> : null}
              renderItem={({ item }) => (
                <TouchableOpacity nativeID={`support-order-option-${item.id}`} accessibilityRole="button"
                  onPress={() => { setSelected(item); setOpen(false); }}
                  style={{ flexDirection: 'row', alignItems: 'center', minHeight: componentSize.input, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: C.line }}>
                  <OrderLine order={item} C={C} />
                </TouchableOpacity>
              )} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
