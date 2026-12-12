import { componentSize, radius, spacing, typography } from '../../../../theme/tokens';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AiScanButton from '../AiScanButton';
import { Ionicons } from '@expo/vector-icons';
import type { FocusBox } from '../../../../services/api/aiService';
import { useAppTheme } from '../../../../theme';
import { useFocusFrame } from '../../hooks/useFocusFrame';
import type { FocusCorner } from '../../hooks/focusFrameMath';

interface AiScanFocusStepProps {
  imageUri: string | null;
  onConfirmFocus: (focusBox: FocusBox, imgSize: { width: number; height: number } | null) => void;
  onRetake: () => void;
}

const PRESETS: { key: 'medium' | 'close' | 'full'; label: string }[] = [
  { key: 'medium', label: 'Khung vừa' },
  { key: 'close', label: 'Focus gần' },
  { key: 'full', label: 'Toàn ảnh' },
];
const HANDLE_SIZE = 40;

export function AiScanFocusStep({ imageUri, onConfirmFocus, onRetake }: AiScanFocusStepProps) {
  const { colors } = useAppTheme();
  const f = useFocusFrame();
  const insets = useSafeAreaInsets();
  const { width: cw, height: ch } = f.container;
  const { left, top, width: fw, height: fh } = f.focusPx;
  const rightW = Math.max(0, cw - left - fw);
  const bottomH = Math.max(0, ch - top - fh);
  const clampHandle = (pos: number, max: number) => Math.max(0, Math.min(Math.max(0, max - HANDLE_SIZE), pos - HANDLE_SIZE / 2));

  const corners: { key: FocusCorner; x: number; y: number; icon: 'resize-outline' | 'ellipse' }[] = [
    { key: 'tl', x: left, y: top, icon: 'ellipse' },
    { key: 'tr', x: left + fw, y: top, icon: 'ellipse' },
    { key: 'bl', x: left, y: top + fh, icon: 'ellipse' },
    { key: 'br', x: left + fw, y: top + fh, icon: 'resize-outline' },
  ];

  return (
    <View nativeID="modal-ai-focus-body" style={[s.body, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
      <View style={s.introRow}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[s.eyebrow, { color: colors.brand }]}>02 / CĂN CHỈNH ẢNH</Text>
          <Text accessibilityRole="header" style={[s.title, { color: colors.text }]}>Giữ trọn thiết bị trong khung</Text>
        </View>
        <Pressable nativeID="btn-focus-retake" accessibilityRole="button" onPress={onRetake} style={[s.retakeBtn, { backgroundColor: colors.brandTint, borderColor: colors.border }]}>
          <Ionicons name="camera-reverse-outline" size={18} color={colors.brand} />
          <Text style={[s.retakeText, { color: colors.brand }]}>Chọn lại</Text>
        </Pressable>
      </View>
      <View style={[s.canvas, { borderColor: colors.border }]} onLayout={f.onLayoutContainer}>
        {imageUri ? (
          <Image
            accessibilityLabel="Ảnh cần chọn vùng focus"
            source={{ uri: imageUri }}
            resizeMode="contain"
            style={{ ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' }}
            onLoad={(e) => f.onImageLoad(e.nativeEvent.source?.width || 0, e.nativeEvent.source?.height || 0)}
          />
        ) : null}

        <View pointerEvents="none" style={[s.mask, { top: 0, left: 0, right: 0, height: top }]} />
        <View pointerEvents="none" style={[s.mask, { top, left: 0, width: left, height: fh }]} />
        <View pointerEvents="none" style={[s.mask, { top, right: 0, width: rightW, height: fh }]} />
        <View pointerEvents="none" style={[s.mask, { bottom: 0, left: 0, right: 0, height: bottomH }]} />

        <View testID="ai-focus-box" style={[s.focusBox, f.focusPx]} {...f.moveResponder.panHandlers}>
          <View style={[s.gridV, { left: '33%' }]} />
          <View style={[s.gridV, { left: '66%' }]} />
          <View style={[s.gridH, { top: '33%' }]} />
          <View style={[s.gridH, { top: '66%' }]} />
          <View style={[s.bracket, s.bTL]} />
          <View style={[s.bracket, s.bTR]} />
          <View style={[s.bracket, s.bBL]} />
          <View style={[s.bracket, s.bBR]} />
          <View pointerEvents="none" style={s.centerDot}><View style={s.centerCore} /></View>
        </View>

        {corners.map((c) => (
          <View
            key={c.key}
            testID={`focus-corner-${c.key}`}
            style={[s.cornerTouch, { left: clampHandle(c.x, cw), top: clampHandle(c.y, ch) }]}
            {...f.cornerResponders[c.key].panHandlers}
          >
            <View style={[s.cornerKnob, c.key === 'br' && s.cornerKnobPrimary]}>
              {c.key === 'br' ? <Ionicons name="resize-outline" size={14} color="#0F172A" /> : null}
            </View>
          </View>
        ))}

        <View pointerEvents="none" style={s.hudBadge}>
          <Ionicons name="move-outline" size={13} color="#38BDF8" />
          <Text style={s.hudText}>Kéo để di chuyển · Kéo góc để đổi cỡ</Text>
        </View>
      </View>

      <View style={s.presetRow}>
        {PRESETS.map((p) => {
          const active = f.activePreset === p.key;
          return (
            <Pressable key={p.key} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => f.applyPreset(p.key)} style={[s.presetChip, { backgroundColor: active ? colors.primaryLight : colors.surfaceMuted, borderColor: active ? colors.primary : colors.border }]}>
              <Ionicons name={p.key === 'close' ? 'expand-outline' : p.key === 'full' ? 'image-outline' : 'scan-outline'} size={16} color={active ? colors.brand : colors.textMuted} />
              <Text style={[s.presetText, { color: active ? colors.primary : colors.textSub }]}>{p.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[s.hint, { color: colors.textMuted }]}>Chọn vùng ảnh rõ một thiết bị để nhận gợi ý phù hợp hơn.</Text>
      <View>
        <AiScanButton active label="Cắt ảnh & Quét AI" iconName="scan-outline" nativeID="btn-scan-focused-region"
          accessibilityLabel="Cắt ảnh và quét vùng đã chọn" onPress={() => onConfirmFocus(f.box, f.imgSize)} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.lg, gap: spacing.sm },
  introRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.xs },
  eyebrow: { fontSize: 9, fontWeight: '700', letterSpacing: 1.5 },
  title: { fontSize: 16, lineHeight: 23, fontWeight: '700' },
  hint: { ...typography.caption, textAlign: 'center', paddingBottom: spacing.xs },
  canvas: { flex: 1, minHeight: 160, borderRadius: 20, overflow: 'hidden', backgroundColor: '#050B14', borderWidth: 1, position: 'relative' },
  mask: { position: 'absolute', backgroundColor: 'rgba(3,7,18,0.7)' },
  focusBox: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(56,189,248,0.9)', justifyContent: 'center', alignItems: 'center' },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  gridH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  bracket: { position: 'absolute', width: 20, height: 20, borderColor: '#38BDF8' },
  bTL: { top: -1, left: -1, borderTopWidth: 3.5, borderLeftWidth: 3.5 },
  bTR: { top: -1, right: -1, borderTopWidth: 3.5, borderRightWidth: 3.5 },
  bBL: { bottom: -1, left: -1, borderBottomWidth: 3.5, borderLeftWidth: 3.5 },
  bBR: { bottom: -1, right: -1, borderBottomWidth: 3.5, borderRightWidth: 3.5 },
  centerDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(165,243,252,0.7)', alignItems: 'center', justifyContent: 'center' },
  centerCore: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#CFFAFE' },
  cornerTouch: { position: 'absolute', width: HANDLE_SIZE, height: HANDLE_SIZE, alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  cornerKnob: { width: 18, height: 18, borderRadius: radius.control, backgroundColor: '#FFFFFF', borderWidth: 2.5, borderColor: '#38BDF8', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3, elevation: 4 },
  cornerKnobPrimary: { width: 26, height: 26, borderRadius: radius.control, backgroundColor: '#38BDF8', borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  hudBadge: { position: 'absolute', top: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: 'rgba(5,11,20,0.78)', borderWidth: 1, borderColor: 'rgba(56,189,248,0.35)' },
  hudText: { fontSize: typography.caption.fontSize, fontWeight: '600', color: '#E0F2FE' },
  presetRow: { flexDirection: 'row', gap: spacing.sm },
  presetChip: { flex: 1, minHeight: 48, gap: 6, flexDirection: 'row', justifyContent: 'center', paddingVertical: spacing.sm, borderRadius: radius.control, borderWidth: 1, alignItems: 'center' },
  presetText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  retakeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, minHeight: componentSize.touch, borderRadius: radius.control, borderWidth: 1 },
  retakeText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
});
