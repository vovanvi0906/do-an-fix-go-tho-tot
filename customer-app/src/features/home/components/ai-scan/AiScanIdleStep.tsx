import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../../theme';

interface AiScanIdleStepProps {
  onLaunchCamera: () => void;
  onLaunchLibrary: () => void;
}

const TIPS = [
  { icon: 'sunny-outline', label: 'Đủ ánh sáng' },
  { icon: 'scan-outline', label: 'Cận đối tượng' },
  { icon: 'eye-outline', label: 'Rõ nét toàn cảnh' },
] as const;

export function AiScanIdleStep({ onLaunchCamera, onLaunchLibrary }: AiScanIdleStepProps) {
  const { colors } = useAppTheme();

  return (
    <View nativeID="modal-ai-idle-body" style={s.body}>
      <LinearGradient colors={['#081224', '#0E223D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.viewfinderCard}>
        <View style={[s.corner, s.cTL]} />
        <View style={[s.corner, s.cTR]} />
        <View style={[s.corner, s.cBL]} />
        <View style={[s.corner, s.cBR]} />

        <View style={s.hudRow}>
          <View style={s.hudChip}>
            <View style={s.hudDot} />
            <Text style={s.hudChipText}>FIXGO VISION</Text>
          </View>
          <View style={s.hudChipMuted}>
            <Ionicons name="sparkles-outline" size={11} color="#7DD3FC" />
            <Text style={s.hudChipText}>Tự động nhận diện</Text>
          </View>
        </View>

        <View style={s.reticleWrap}>
          <View style={s.reticleOuter}>
            <LinearGradient colors={['rgba(56,189,248,0.28)', 'rgba(14,165,233,0.08)']} style={s.reticleInner}>
              <Ionicons name="camera-outline" size={32} color="#38BDF8" />
            </LinearGradient>
          </View>
        </View>

        <Text style={s.title}>Chụp hoặc chọn ảnh thiết bị</Text>
        <Text style={s.desc}>
          Đưa một đối tượng vào giữa khung. Nếu có nhiều đối tượng, hãy chọn vùng ảnh hoặc chụp lại.
        </Text>

        <View style={s.tipsRow}>
          {TIPS.map((tip) => (
            <View key={tip.label} style={s.tipPill}>
              <Ionicons name={tip.icon} size={12} color="#38BDF8" />
              <Text style={s.tipText}>{tip.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <View style={s.actionsCol}>
        <Pressable
          nativeID="btn-launch-camera-ai"
          accessible
          accessibilityRole="button"
          accessibilityLabel="Mở máy ảnh để chụp ngay"
          onPress={onLaunchCamera}
          style={({ pressed }) => [s.primaryWrap, pressed && s.pressed]}
        >
          <LinearGradient colors={['#0EA5E9', '#0284C7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.primaryBtn}>
            <View style={s.actionIconGlass}>
              <Ionicons name="camera" size={20} color="#FFFFFF" />
            </View>
            <View style={s.actionTextCol}>
              <Text style={s.primaryText}>Mở máy ảnh (Camera)</Text>
              <Text style={s.primarySub}>Chụp rõ đối tượng bạn muốn chọn dịch vụ</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#E0F2FE" />
          </LinearGradient>
        </Pressable>

        <Pressable
          nativeID="btn-launch-library-ai"
          accessible
          accessibilityRole="button"
          accessibilityLabel="Chọn ảnh từ bộ sưu tập"
          onPress={onLaunchLibrary}
          style={({ pressed }) => [
            s.secondaryBtn,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            pressed && s.pressed,
          ]}
        >
          <View style={[s.secondaryIconBox, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="images-outline" size={20} color={colors.primary} />
          </View>
          <View style={s.actionTextCol}>
            <Text style={[s.secondaryText, { color: colors.textDark }]}>Chọn từ thư viện ảnh</Text>
            <Text style={[s.secondarySub, { color: colors.textSub }]}>Tải ảnh có sẵn trong máy của bạn</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  body: { padding: 18, gap: 16 },
  viewfinderCard: { borderRadius: 22, borderWidth: 1, borderColor: 'rgba(56,189,248,0.28)', paddingHorizontal: 18, paddingVertical: 18, alignItems: 'center', gap: 10 },
  corner: { position: 'absolute', width: 18, height: 18, borderColor: '#38BDF8' },
  cTL: { top: 10, left: 10, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 6 },
  cTR: { top: 10, right: 10, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 6 },
  cBL: { bottom: 10, left: 10, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 6 },
  cBR: { bottom: 10, right: 10, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 6 },
  hudRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hudChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(56,189,248,0.14)', borderWidth: 1, borderColor: 'rgba(56,189,248,0.35)' },
  hudDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#38BDF8' },
  hudChipMuted: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.06)' },
  hudChipText: { fontSize: 10, fontWeight: '700', color: '#E0F2FE', letterSpacing: 0.4 },
  reticleWrap: { marginVertical: 4 },
  reticleOuter: { width: 84, height: 84, borderRadius: 42, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(56,189,248,0.45)', alignItems: 'center', justifyContent: 'center' },
  reticleInner: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(56,189,248,0.45)' },
  title: { fontSize: 16, fontWeight: '800', color: '#F8FAFC', textAlign: 'center' },
  desc: { fontSize: 12, color: '#CBD5E1', textAlign: 'center', lineHeight: 17.5 },
  tipsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 2 },
  tipPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.7)', borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' },
  tipText: { fontSize: 11, fontWeight: '600', color: '#E2E8F0' },
  actionsCol: { gap: 10 },
  primaryWrap: { borderRadius: 16, overflow: 'hidden' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16 },
  actionIconGlass: { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  actionTextCol: { flex: 1 },
  primaryText: { fontSize: 14.5, fontWeight: '700', color: '#FFFFFF' },
  primarySub: { fontSize: 11.5, color: '#E0F2FE', marginTop: 1 },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, borderWidth: 1 },
  secondaryIconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 14, fontWeight: '700' },
  secondarySub: { fontSize: 11.5, marginTop: 1 },
  pressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
});
