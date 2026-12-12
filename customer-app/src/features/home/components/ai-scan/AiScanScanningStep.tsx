import React from 'react';
import { View, Text, Image, ScrollView, Animated, useWindowDimensions, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../../../theme';
import { useButtonMotion } from '../../../../components/ui/useButtonMotion';
import type { FocusBox } from '../../../../services/api/aiService';
import { computeCroppedFrameStyle } from '../../hooks/focusFrameMath';
import { SCAN_MESSAGES } from '../../hooks/useAiScanFlow';
import { spacing, typography } from '../../../../theme/tokens';

interface AiScanScanningStepProps {
  imageUri: string | null;
  focusBox?: FocusBox | null;
  focusImgSize?: { width: number; height: number } | null;
  statusTextIndex: number;
}

export function AiScanScanningStep({ imageUri, focusBox, focusImgSize, statusTextIndex }: AiScanScanningStepProps) {
  const { colors: C } = useAppTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const frameSize = Math.max(150, Math.min(width - 96, 276));
  const cropped = computeCroppedFrameStyle(focusBox, focusImgSize, frameSize);
  const motion = useButtonMotion({ blocked: false, active: true, shimmer: true, width: cropped.frameW });
  return <ScrollView nativeID="modal-ai-scanning-body" style={s.scroll} showsVerticalScrollIndicator={false}
    contentContainerStyle={[s.body, { paddingBottom: Math.max(insets.bottom, spacing.section) }]}>
    <View style={s.copy}>
      <Text style={[s.eyebrow, { color: C.brand }]}>03 / AI VISION</Text>
      <Text accessibilityRole="header" style={[s.title, { color: C.text }]}>Đang tìm gợi ý cho bạn</Text>
      <Text style={[s.subtitle, { color: C.textSecondary }]}>AI đang phân tích thiết bị trong vùng ảnh bạn đã chọn.</Text>
    </View>
    <View style={s.scanner}>
      <LinearGradient colors={['#091625', '#12364D', '#091625']} style={StyleSheet.absoluteFill} />
      <View nativeID="modal-ai-image-scan-container" style={[s.frame, { width: cropped.frameW, height: cropped.frameH }]}>
        {imageUri ? <Image accessibilityLabel="Ảnh thiết bị đang phân tích" source={{ uri: imageUri }} style={[s.image, cropped.imageStyle]} resizeMode="cover" /> : null}
        <LinearGradient colors={['rgba(2,12,27,0.18)', 'transparent', 'rgba(2,12,27,0.45)']} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={s.grid}>
          {[1, 2, 3].map(index => <React.Fragment key={index}>
            <View style={[s.gridV, { left: `${index * 25}%` }]} /><View style={[s.gridH, { top: `${index * 25}%` }]} />
          </React.Fragment>)}
        </View>
        <Animated.View pointerEvents="none" style={[s.beam, { transform: [{ translateY: motion.breath.interpolate({ inputRange: [0, 1], outputRange: [0, cropped.frameH - 32] }) }] }]}>
          <LinearGradient colors={['transparent', 'rgba(34,211,238,0.38)']} style={{ flex: 1 }} />
          <LinearGradient colors={['transparent', '#67E8F9', '#ECFEFF', '#67E8F9', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.laser} />
        </Animated.View>
        <View style={[s.corner, s.tl]} /><View style={[s.corner, s.tr]} />
        <View style={[s.corner, s.bl]} /><View style={[s.corner, s.br]} />
        <View style={s.frameBadge}><View style={s.dot} /><Text style={s.frameLabel}>VÙNG ẢNH ĐÃ CHỌN</Text></View>
      </View>
    </View>
    <View nativeID="modal-ai-scan-status-box" style={[s.status, { backgroundColor: C.brandTint, borderColor: C.brand + '55' }]}>
      <View style={s.statusRow}>
        <Animated.View style={{ transform: [{ rotate: motion.sweep.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
          <Ionicons name="scan-outline" size={24} color={C.brand} />
        </Animated.View>
        <Text accessibilityLiveRegion="polite" style={[typography.label, s.statusText, { color: C.text }]}>{SCAN_MESSAGES[statusTextIndex] || 'Đang phân tích ảnh…'}</Text>
      </View>
      <View style={[s.track, { backgroundColor: C.border }]} accessibilityRole="progressbar" accessibilityLabel="Đang phân tích ảnh" accessibilityValue={{ text: 'Đang chờ kết quả' }}>
        <Animated.View style={[s.segment, { backgroundColor: C.brand,
          transform: [{ translateX: motion.breath.interpolate({ inputRange: [0, 1], outputRange: [-25, 130] }) }],
        }]} />
      </View>
      <Text style={[typography.caption, { color: C.textSecondary }]}>Bạn sẽ xác nhận thiết bị và chọn dịch vụ sau khi có kết quả.</Text>
    </View>
    <View style={s.notice}><Ionicons name="shield-checkmark-outline" size={16} color={C.textMuted} />
      <Text style={[s.noticeText, { color: C.textMuted }]}>Kết quả AI là gợi ý, không thay thế kiểm tra trực tiếp của thợ.</Text>
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  scroll: { flexShrink: 1 },
  body: { padding: spacing.lg, alignItems: 'center', gap: spacing.xl },
  copy: { alignItems: 'center', gap: spacing.sm },
  eyebrow: { fontSize: 10, letterSpacing: 1.8, fontWeight: '700' },
  title: { fontSize: 23, lineHeight: 31, fontWeight: '700', textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { ...typography.caption, textAlign: 'center' },
  scanner: { width: '100%', alignItems: 'center', padding: spacing.lg, borderRadius: 22, borderWidth: 1, borderColor: '#214660', overflow: 'hidden' },
  frame: { borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#67E8F9' },
  image: { width: '100%', height: '100%' },
  grid: { ...StyleSheet.absoluteFillObject },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 0.5, backgroundColor: 'rgba(165,243,252,0.22)' },
  gridH: { position: 'absolute', left: 0, right: 0, height: 0.5, backgroundColor: 'rgba(165,243,252,0.22)' },
  beam: { position: 'absolute', left: 0, right: 0, top: 0, height: 32 },
  laser: { height: 2, shadowColor: '#22D3EE', shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  corner: { position: 'absolute', width: 20, height: 20, borderColor: '#A5F3FC' },
  tl: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 },
  tr: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 },
  br: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 },
  frameBadge: { position: 'absolute', bottom: 10, left: 10, flexDirection: 'row', gap: 6, alignItems: 'center', padding: 6, backgroundColor: 'rgba(4,19,34,0.85)', borderRadius: 6 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#67E8F9' },
  frameLabel: { color: '#CFFAFE', fontSize: 8, fontWeight: '700', letterSpacing: 1 },
  status: { width: '100%', padding: spacing.lg, gap: spacing.md, borderRadius: 18, borderWidth: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statusText: { flex: 1 },
  track: { height: 3, borderRadius: 2, overflow: 'hidden' },
  segment: { width: '35%', height: 3, borderRadius: 2 },
  notice: { flexDirection: 'row', gap: spacing.sm },
  noticeText: { ...typography.caption, flex: 1 },
});
