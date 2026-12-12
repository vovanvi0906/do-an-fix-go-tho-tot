import { radius, spacing, typography } from '../../../theme/tokens';
import React, { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { FocusBox } from '../hooks/focusFrameMath';
import { useAppTheme } from '../../../theme';
import { useFocusFrame } from '../hooks/useFocusFrame';
import type { FocusCorner } from '../hooks/focusFrameMath';

interface EvidenceFocusFrameProps {
  imageUri: string;
  busy: boolean;
  onSelection: (selection: { sourceUri: string; box: FocusBox; size: { width: number; height: number } } | null) => void;
}

const PRESETS: { key: 'medium' | 'close' | 'full'; label: string }[] = [
  { key: 'medium', label: 'Khung vừa' },
  { key: 'close', label: 'Focus gần' },
  { key: 'full', label: 'Toàn ảnh' },
];
const HANDLE_SIZE = 40;

export function EvidenceFocusFrame({ imageUri, busy, onSelection }: EvidenceFocusFrameProps) {
  const { colors } = useAppTheme();
  const f = useFocusFrame();
  useEffect(() => {
    onSelection(f.imgSize ? { sourceUri: imageUri, box: f.box, size: f.imgSize } : null);
  }, [imageUri, f.box, f.imgSize, onSelection]);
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
    <View style={s.body} pointerEvents={busy ? 'none' : 'auto'}>
      <View style={[s.canvas, { borderColor: colors.border }]} onLayout={f.onLayoutContainer}>
        {imageUri ? (
          <Image
            accessibilityLabel="Ảnh cần căn chỉnh"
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

        <View testID="evidence-focus-box" style={[s.focusBox, f.focusPx]} {...f.moveResponder.panHandlers}>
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
            <Pressable key={p.key} accessibilityRole="button" accessibilityState={{ selected: active }} disabled={busy} onPress={() => f.applyPreset(p.key)} style={[s.presetChip, { backgroundColor: active ? colors.brandTint : colors.disabledBg, borderColor: active ? colors.primary : colors.border }]}>
              <Ionicons name={p.key === 'close' ? 'expand-outline' : p.key === 'full' ? 'image-outline' : 'scan-outline'} size={16} color={active ? colors.brand : colors.textMuted} />
              <Text style={[s.presetText, { color: active ? colors.primary : colors.textSecondary }]}>{p.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[s.hint, { color: colors.textMuted }]}>Giữ đầy đủ khu vực sửa chữa trong khung. Chỉ vùng đã chọn được gửi.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, padding: spacing.md, gap: spacing.sm },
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
});
