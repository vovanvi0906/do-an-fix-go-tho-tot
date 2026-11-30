import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react-native';
import * as WorkerUI from '../../workbench/WorkerUI';

/** Professional dark/light-aware confirmation modal after registering worker services. */
export function ServiceRegistrationSuccessModal({
  visible,
  requestedCount = 0,
  serviceNames = [],
  onConfirm,
  onRegisterMore,
}) {
  const { C } = WorkerUI.useWorkerUI();
  const previewNames = serviceNames.slice(0, 3);
  const extraCount = Math.max(0, serviceNames.length - previewNames.length);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onConfirm}>
      <View style={[styles.backdrop, { backgroundColor: C.overlay }]}>
        <View
          nativeID="service-registration-success-modal"
          style={[styles.card, { backgroundColor: C.paper, borderColor: C.line }]}
        >
          <View style={styles.heroWrap}>
            <View style={[styles.haloOuter, { backgroundColor: C.mint }]}>
              <View style={[styles.haloInner, { backgroundColor: C.bg, borderColor: C.green }]}>
                <CheckCircle2 size={30} color={C.green} />
              </View>
            </View>
            <View style={[styles.statusPill, { backgroundColor: C.mint }]}>
              <Text style={[styles.statusPillText, { color: C.green }]}>
                ĐÃ GỬI YÊU CẦU THÀNH CÔNG
              </Text>
            </View>
            <Text style={[styles.title, { color: C.ink }]}>Đã gửi đăng ký dịch vụ</Text>
            <Text style={[styles.subtitle, { color: C.muted }]}>
              {requestedCount} dịch vụ đang chờ quản trị viên xét duyệt trước khi bạn nhận đơn.
            </Text>
          </View>

          {previewNames.length > 0 && (
            <View style={[styles.summaryBox, { backgroundColor: C.bg, borderColor: C.line }]}>
              <View style={styles.summaryHead}>
                <Text style={[styles.summaryLabel, { color: C.muted }]}>Dịch vụ vừa đăng ký</Text>
                <View style={[styles.pendingTag, { backgroundColor: C.warningBg }]}>
                  <Text style={[styles.pendingTagText, { color: C.amber }]}>• Chờ duyệt</Text>
                </View>
              </View>
              {previewNames.map((name, idx) => (
                <Text key={`${name}-${idx}`} style={[styles.serviceName, { color: C.ink }]} numberOfLines={1}>
                  ✓ {name}
                </Text>
              ))}
              {extraCount > 0 && (
                <Text style={[styles.extraText, { color: C.muted }]}>+{extraCount} dịch vụ khác</Text>
              )}
            </View>
          )}

          <View style={[styles.timelineBox, { backgroundColor: C.bg, borderColor: C.line }]}>
            <View style={styles.stepRow}>
              <ShieldCheck size={16} color={C.green} />
              <Text style={[styles.stepText, { color: C.ink }]}>Hệ thống đã ghi nhận yêu cầu hợp lệ</Text>
            </View>
            <View style={styles.stepRow}>
              <Clock size={16} color={C.amber} />
              <Text style={[styles.stepText, { color: C.muted }]}>
                Tự động bật nhận đơn ngay khi Admin phê duyệt
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <WorkerUI.Button nativeID="btn-success-view-services" onPress={onConfirm}>
              Xem dịch vụ của tôi
            </WorkerUI.Button>
            {onRegisterMore && (
              <Pressable
                nativeID="btn-success-register-more"
                accessibilityRole="button"
                onPress={onRegisterMore}
                style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.65 : 1 }]}
              >
                <Text style={[styles.secondaryText, { color: C.green }]}>
                  Đăng ký thêm dịch vụ khác
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 20 },
  card: { borderRadius: 24, borderWidth: 1, padding: 22, gap: 16 },
  heroWrap: { alignItems: 'center', gap: 8 },
  haloOuter: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  haloInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusPillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  summaryBox: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 6 },
  summaryHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  summaryLabel: { fontSize: 12, fontWeight: '600' },
  pendingTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pendingTagText: { fontSize: 11, fontWeight: '700' },
  serviceName: { fontSize: 13, fontWeight: '600' },
  extraText: { fontSize: 12 },
  timelineBox: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 8 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepText: { flex: 1, fontSize: 12.5, lineHeight: 17 },
  actions: { gap: 8, marginTop: 2 },
  secondaryBtn: { minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 13.5, fontWeight: '600' },
});
