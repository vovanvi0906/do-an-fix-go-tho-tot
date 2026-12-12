import React from 'react';
import { View, Text, Switch, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Radio, Pause, ShieldCheck, ChevronRight } from 'lucide-react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';
import { radius, spacing, typography } from '../../../theme/tokens';

export function AvailabilityCard({ online, busy, disabled, onChange, face, onFacePress }) {
  const { C } = useWorkerUI();
  const tone = online ? C.success : C.green;
  const Icon = online ? Radio : Pause;
  return (
    <View nativeID="worker-toggle-online-switch" style={[s.card, { backgroundColor: C.paper, borderColor: C.line }]}>
      <View style={s.top}>
        <View style={[s.badge, { backgroundColor: online ? C.successBg : C.mint }]}>
          <Icon size={16} color={tone} />
          <Text style={[s.badgeText, { color: tone }]}>{online ? 'Đang nhận đơn' : 'Đang tạm nghỉ'}</Text>
        </View>
        <Text style={[s.caption, { color: C.textMuted }]}>TRẠNG THÁI LÀM VIỆC</Text>
      </View>
      <Text accessibilityRole="header" style={[s.title, { color: C.ink }]}>
        {online ? 'Sẵn sàng đón việc mới.' : 'Sẵn sàng cho\nngày làm việc mới?'}
      </Text>
      <Text style={[s.description, { color: C.muted }]}>
        {online ? 'FixGo sẽ thông báo khi có công việc phù hợp với bạn.' : 'Bật nhận đơn để kết nối với khách hàng gần bạn.'}
      </Text>
      <View style={[s.control, { backgroundColor: C.bg }]}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={[s.controlLabel, { color: C.ink }]}>{online ? 'Bạn đang trực tuyến' : 'Bật nhận công việc'}</Text>
          <Text style={[s.helper, { color: C.muted }]}>{busy ? 'Đang cập nhật trạng thái…' : online ? 'Tắt khi bạn cần nghỉ ngơi' : 'Bắt đầu khi bạn đã sẵn sàng'}</Text>
        </View>
        {busy && <ActivityIndicator accessibilityLabel="Đang cập nhật trạng thái nhận đơn" color={C.green} />}
        <Switch accessibilityLabel="Bật nhận đơn" accessibilityState={{ busy }} value={online} onValueChange={onChange} disabled={disabled}
          trackColor={{ false: C.controlBorder, true: C.green }} thumbColor={online ? C.onPrimary : C.paper} />
      </View>
      <TouchableOpacity nativeID="worker-home-face-status" accessibilityRole="button" onPress={onFacePress}
        style={[s.verification, { borderTopColor: C.line }]}>
        <ShieldCheck size={16} color={face.enrolled ? C.success : C.muted} />
        <Text style={[s.verificationText, { color: face.enrolled ? C.success : C.muted }]}>{face.text}</Text>
        <ChevronRight size={16} color={C.textMuted} />
      </TouchableOpacity>
    </View>
  );
}
const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.card, padding: spacing.xl, marginTop: spacing.section, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, flexWrap: 'wrap' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill },
  badgeText: { ...typography.caption, fontWeight: '600' },
  caption: { fontSize: 10, lineHeight: 16, fontWeight: '700', letterSpacing: 1 },
  title: { ...typography.display, letterSpacing: -0.8, marginTop: spacing.xl },
  description: { ...typography.caption, marginTop: spacing.sm },
  control: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', padding: spacing.md, borderRadius: radius.control, marginTop: spacing.xl, minHeight: 72 },
  controlLabel: { ...typography.caption, fontWeight: '700' },
  helper: { fontSize: 12, lineHeight: 18 },
  verification: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderTopWidth: 1, marginTop: spacing.lg, paddingTop: spacing.md, minHeight: 48 },
  verificationText: { ...typography.caption, flex: 1, fontWeight: '500' },
});
