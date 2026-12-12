import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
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
  overlay: { flex: 1, justifyContent: 'center', padding: spacing.section },
  card: { maxHeight: '90%', borderRadius: radius.card, borderWidth: 1, padding: spacing.xl, gap: spacing.xl },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: spacing.lg },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  iconCircle: { width: 62, height: 62, borderRadius: radius.card, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { width: 36, height: 36, borderRadius: radius.card, alignItems: 'center', justifyContent: 'center' },
  heading: { gap: spacing.sm },
  eyebrow: { fontSize: typography.caption.fontSize, fontWeight: '700', letterSpacing: 1.2 },
  title: { fontSize: typography.title.fontSize, lineHeight: typography.section.lineHeight, fontWeight: '700' },
  serviceCard: { borderWidth: 1, borderRadius: radius.card, padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  serviceInfo: { flex: 1, gap: spacing.xs },
  caption: { fontSize: typography.caption.fontSize },
  serviceName: { fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, fontWeight: '700' },
  message: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  reasonCard: { padding: spacing.md, borderRadius: radius.control, gap: spacing.xs },
  reasonLabel: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  primary: { flex: 1.4, minHeight: componentSize.touch, paddingHorizontal: spacing.md, borderRadius: radius.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  secondary: { flex: 1, minHeight: componentSize.touch, paddingHorizontal: spacing.md, borderRadius: radius.control, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
});
