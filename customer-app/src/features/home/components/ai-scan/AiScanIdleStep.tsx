import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../../../theme';
import { spacing, typography } from '../../../../theme/tokens';
import { useButtonMotion } from '../../../../components/ui/useButtonMotion';
import AiScanButton from '../AiScanButton';
import { AiScanIdleVisual } from './AiScanIdleVisual';

interface AiScanIdleStepProps {
  onLaunchCamera: () => void;
  onLaunchLibrary: () => void;
}

const TIPS = [
  { icon: 'sunny-outline', label: 'Đủ ánh sáng' },
  { icon: 'scan-outline', label: 'Một thiết bị' },
  { icon: 'aperture-outline', label: 'Ảnh rõ nét' },
] as const;

export function AiScanIdleStep({ onLaunchCamera, onLaunchLibrary }: AiScanIdleStepProps) {
  const { colors: C } = useAppTheme();
  const insets = useSafeAreaInsets();
  const library = useButtonMotion({ blocked: false, shimmer: false, active: true, width: 0 });
  return <ScrollView nativeID="modal-ai-idle-body" style={s.scroll} showsVerticalScrollIndicator={false}
    contentContainerStyle={[s.body, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
    <AiScanIdleVisual />
    <View style={s.copy}>
      <Text accessibilityRole="header" style={[s.title, { color: C.text }]}>Thiết bị cần sửa? Chụp ngay.</Text>
      <Text style={[s.subtitle, { color: C.textSecondary }]}>Đưa thiết bị vào giữa ảnh. AI sẽ gợi ý để bạn xác nhận và chọn dịch vụ phù hợp.</Text>
    </View>
    <View style={s.tips}>
      {TIPS.map(tip => <View key={tip.label} style={[s.tip, { backgroundColor: C.brandTint, borderColor: C.border }]}>
        <Ionicons name={tip.icon} size={16} color={C.brand} />
        <Text style={[s.tipText, { color: C.textSecondary }]}>{tip.label}</Text>
      </View>)}
    </View>
    <AiScanButton active onPress={onLaunchCamera} label="Mở máy ảnh" nativeID="btn-launch-camera-ai" accessibilityLabel="Mở máy ảnh để chụp ngay" />
    <Animated.View style={{ transform: [{ scale: library.scale }] }}>
      <Pressable nativeID="btn-launch-library-ai" accessibilityRole="button" accessibilityLabel="Chọn ảnh từ bộ sưu tập"
        onPress={onLaunchLibrary} onPressIn={library.pressIn} onPressOut={library.pressOut}
        style={({ pressed }) => [s.library, { backgroundColor: pressed ? C.brandTint : C.surface, borderColor: C.controlBorder }]}>
        <View style={[s.libraryIcon, { backgroundColor: C.brandTint }]}><Ionicons name="images-outline" size={22} color={C.brand} /></View>
        <View style={s.libraryCopy}>
          <Text style={[typography.label, { color: C.text }]}>Chọn từ thư viện ảnh</Text>
          <Text style={[typography.caption, { color: C.textMuted }]}>Dùng ảnh có sẵn trên thiết bị</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
      </Pressable>
    </Animated.View>
    <View style={s.privacy}>
      <Ionicons name="shield-checkmark-outline" size={16} color={C.textMuted} />
      <Text style={[s.privacyText, { color: C.textMuted }]}>Ảnh chỉ được gửi để phân tích khi bạn tiếp tục. Tránh chụp thông tin cá nhân không cần thiết.</Text>
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  scroll: { flexShrink: 1 },
  body: { padding: spacing.lg, gap: spacing.lg },
  copy: { alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 21, lineHeight: 29, fontWeight: '700', textAlign: 'center', letterSpacing: -0.4 },
  subtitle: { ...typography.label, fontWeight: '400', textAlign: 'center' },
  tips: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  tip: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 5, paddingHorizontal: 5, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  tipText: { fontSize: 10, lineHeight: 15, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  library: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, minHeight: 68 },
  libraryIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  libraryCopy: { flex: 1, gap: 2 },
  privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  privacyText: { ...typography.caption, flex: 1 },
});
