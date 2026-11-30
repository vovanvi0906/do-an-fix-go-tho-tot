import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, XCircle, X, ArrowUpRight, Wrench } from 'lucide-react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';

export function ServiceReviewNotificationModal({ notification, onClose, onViewServices }) {
  const { C } = useWorkerUI();
  if (!notification) return null;
  const approved = notification.type === 'WORKER_SERVICE_APPROVED';
  const accent = approved ? C.green : C.error;
  const tint = approved ? C.mint : C.errorBg;
  const Icon = approved ? CheckCircle2 : XCircle;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[s.overlay, { backgroundColor: C.overlay }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng thông báo dịch vụ" onPress={onClose} style={StyleSheet.absoluteFillObject} />
        <View nativeID="service-review-notification-modal" style={[s.card, { backgroundColor: C.paper, borderColor: C.line }]}>
          <ScrollView style={s.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
            <View style={s.topRow}>
              <View style={[s.iconCircle, { backgroundColor: tint }]}><Icon size={30} color={accent} /></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng thông báo" onPress={onClose} style={[s.closeIcon, { backgroundColor: C.bg }]}><X size={20} color={C.muted} /></Pressable>
            </View>
            <View style={s.heading}>
              <Text style={[s.eyebrow, { color: accent }]}>XÉT DUYỆT DỊCH VỤ</Text>
              <Text accessibilityRole="header" style={[s.title, { color: C.ink }]}>{approved ? 'Dịch vụ đã được duyệt' : 'Dịch vụ chưa được duyệt'}</Text>
            </View>
            <View style={[s.serviceCard, { backgroundColor: C.bg, borderColor: C.line }]}>
              <Wrench size={19} color={accent} />
              <View style={s.serviceInfo}>
                <Text style={[s.caption, { color: C.muted }]}>Dịch vụ đăng ký</Text>
                <Text style={[s.serviceName, { color: C.ink }]}>{notification.serviceName || 'Dịch vụ của bạn'}</Text>
              </View>
            </View>
            <Text style={[s.message, { color: C.muted }]}>{approved ? 'Bật nhận đơn để nhận các công việc phù hợp với dịch vụ này.' : 'Bạn có thể xem chi tiết và cập nhật đăng ký trong Dịch vụ của tôi.'}</Text>
            {!approved && !!notification.reason && <View style={[s.reasonCard, { backgroundColor: C.errorBg }]}>
              <Text style={[s.reasonLabel, { color: C.error }]}>Lý do từ chối</Text>
              <Text style={[s.message, { color: C.ink }]}>{notification.reason}</Text>
            </View>}
          </ScrollView>
          <View style={s.actions}>
            <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [s.secondary, { backgroundColor: C.bg, borderColor: C.line, opacity: pressed ? 0.7 : 1 }]}><Text style={[s.actionText, { color: C.ink }]}>Đóng</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={onViewServices} style={({ pressed }) => [s.primary, { backgroundColor: C.primary, opacity: pressed ? 0.8 : 1 }]}>
              <Text style={[s.actionText, { color: C.onPrimary }]}>Xem dịch vụ</Text><ArrowUpRight size={17} color={C.onPrimary} />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { maxHeight: '90%', borderRadius: 24, borderWidth: 1, padding: 22, gap: 22 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 18 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  iconCircle: { width: 62, height: 62, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  heading: { gap: 7 },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 23, lineHeight: 30, fontWeight: '800' },
  serviceCard: { borderWidth: 1, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  serviceInfo: { flex: 1, gap: 5 },
  caption: { fontSize: 11.5 },
  serviceName: { fontSize: 15, lineHeight: 22, fontWeight: '700' },
  message: { fontSize: 13, lineHeight: 20 },
  reasonCard: { padding: 14, borderRadius: 14, gap: 6 },
  reasonLabel: { fontSize: 12, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10 },
  primary: { flex: 1.4, minHeight: 48, paddingHorizontal: 12, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondary: { flex: 1, minHeight: 48, paddingHorizontal: 12, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 13.5, fontWeight: '700' },
});
