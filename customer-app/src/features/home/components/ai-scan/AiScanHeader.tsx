import { radius, spacing, typography } from '../../../../theme/tokens';
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { AiScanStep } from '../../hooks/useAiScanFlow';

interface AiScanHeaderProps {
  step: AiScanStep;
  onClose: () => void;
}

const STEPS: { key: AiScanStep; label: string; icon: 'camera-outline' | 'crop-outline' | 'scan-outline' | 'sparkles-outline' }[] = [
  { key: 'idle', label: '1. Chọn', icon: 'camera-outline' },
  { key: 'focus', label: '2. Căn ảnh', icon: 'crop-outline' },
  { key: 'scanning', label: '3. Quét', icon: 'scan-outline' },
  { key: 'result', label: '4. Kết quả', icon: 'sparkles-outline' },
];

export function AiScanHeader({ step, onClose }: AiScanHeaderProps) {
  const activeIdx = STEPS.findIndex((item) => item.key === step);

  return (
    <LinearGradient colors={['#091322', '#0D2A4A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.header}>
      <View style={s.dragHandle} />
      <View style={s.topRow}>
        <View style={s.titleGroup}>
          <LinearGradient colors={['rgba(56,189,248,0.28)', 'rgba(14,165,233,0.12)']} style={s.iconBadge}>
            <Ionicons name="aperture-outline" size={20} color="#38BDF8" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>AI Đề Xuất Dịch Vụ</Text>
            <Text style={s.subtitle}>Nhận diện thiết bị • Tìm dịch vụ nhanh hơn</Text>
          </View>
        </View>

        <Pressable
          nativeID="btn-close-modal"
          accessible
          accessibilityRole="button"
          accessibilityLabel="Đóng cửa sổ nhận diện đối tượng"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          onPress={onClose}
          style={({ pressed }) => [s.closeBtn, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="close" size={18} color="#E2E8F0" />
        </Pressable>
      </View>

      <View style={s.stepperRow}>
        {STEPS.map((item, idx) => {
          const active = idx === activeIdx;
          const done = idx < activeIdx;
          return (
            <View
              key={item.key}
              style={[s.stepPill, active && s.stepPillActive, done && s.stepPillDone]}
            >
              <Ionicons
                name={done ? 'checkmark-circle' : item.icon}
                size={13}
                color={done ? '#34D399' : active ? '#38BDF8' : '#94A3B8'}
              />
              <Text style={[s.stepText, active && s.stepTextActive, done && s.stepTextDone]}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56,189,248,0.14)',
  },
  dragHandle: { alignSelf: 'center', width: 42, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.22)' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  titleGroup: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.4)',
  },
  title: { fontSize: typography.body.fontSize, fontWeight: '700', color: '#F8FAFC', letterSpacing: -0.2 },
  subtitle: { fontSize: typography.caption.fontSize, color: '#93C5FD', marginTop: spacing.none },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  stepperRow: { flexDirection: 'row', gap: spacing.xs },
  stepPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.control,
    backgroundColor: 'rgba(15,23,42,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.15)',
  },
  stepPillActive: {
    backgroundColor: 'rgba(56,189,248,0.18)',
    borderColor: 'rgba(56,189,248,0.55)',
  },
  stepPillDone: {
    backgroundColor: 'rgba(16,185,129,0.14)',
    borderColor: 'rgba(52,211,153,0.35)',
  },
  stepText: { fontSize: typography.caption.fontSize, fontWeight: '600', color: '#94A3B8' },
  stepTextActive: { color: '#FFFFFF', fontWeight: '700' },
  stepTextDone: { color: '#6EE7B7', fontWeight: '700' },
});
