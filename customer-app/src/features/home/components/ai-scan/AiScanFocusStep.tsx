import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
    <View nativeID="modal-ai-focus-body" style={s.body}>
      <View style={[s.canvas, { borderColor: colors.border }]} onLayout={f.onLayoutContainer}>
        {imageUri ? (
          <Image
            accessibilityLabel="Ảnh cần chọn vùng focus"
            source={{ uri: imageUri }}
            resizeMode="contain"
            style={StyleSheet.absoluteFill}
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
          <View style={s.centerDot} />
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
          <Text style={s.hudText}>Kéo khung để di chuyển • Kéo 4 góc để đổi cỡ</Text>
        </View>
      </View>

      <View style={s.presetRow}>
        {PRESETS.map((p) => {
          const active = f.activePreset === p.key;
          return (
            <Pressable key={p.key} accessibilityRole="button" onPress={() => f.applyPreset(p.key)} style={[s.presetChip, { backgroundColor: active ? colors.primaryLight : colors.surfaceMuted, borderColor: active ? colors.primary : colors.border }]}>
              <Text style={[s.presetText, { color: active ? colors.primary : colors.textSub }]}>{p.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerRow}>
        <Pressable nativeID="btn-focus-retake" accessibilityRole="button" onPress={onRetake} style={[s.retakeBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          <Ionicons name="camera-reverse-outline" size={17} color={colors.textDark} />
          <Text style={[s.retakeText, { color: colors.textDark }]}>Chọn lại</Text>
        </Pressable>
        <Pressable nativeID="btn-scan-focused-region" accessible accessibilityRole="button" accessibilityLabel="Cắt ảnh và quét vùng đã chọn" onPress={() => onConfirmFocus(f.box, f.imgSize)} style={({ pressed }) => [s.scanWrap, pressed && { opacity: 0.88 }]}>
          <LinearGradient colors={['#0EA5E9', '#0284C7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.scanBtn}>
            <Ionicons name="crop" size={18} color="#FFFFFF" />
            <Text style={s.scanText}>Cắt ảnh & Quét AI</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 16, gap: 10 },
  canvas: { flex: 1, minHeight: 340, borderRadius: 18, overflow: 'hidden', backgroundColor: '#050B14', borderWidth: 1, position: 'relative' },
  mask: { position: 'absolute', backgroundColor: 'rgba(3,7,18,0.82)' },
  focusBox: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(56,189,248,0.9)', justifyContent: 'center', alignItems: 'center' },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  gridH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  bracket: { position: 'absolute', width: 20, height: 20, borderColor: '#38BDF8' },
  bTL: { top: -1, left: -1, borderTopWidth: 3.5, borderLeftWidth: 3.5 },
  bTR: { top: -1, right: -1, borderTopWidth: 3.5, borderRightWidth: 3.5 },
  bBL: { bottom: -1, left: -1, borderBottomWidth: 3.5, borderLeftWidth: 3.5 },
  bBR: { bottom: -1, right: -1, borderBottomWidth: 3.5, borderRightWidth: 3.5 },
  centerDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(56,189,248,0.85)', borderWidth: 1, borderColor: '#FFFFFF' },
  cornerTouch: { position: 'absolute', width: HANDLE_SIZE, height: HANDLE_SIZE, alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  cornerKnob: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF', borderWidth: 2.5, borderColor: '#38BDF8', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3, elevation: 4 },
  cornerKnobPrimary: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#38BDF8', borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  hudBadge: { position: 'absolute', top: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(5,11,20,0.78)', borderWidth: 1, borderColor: 'rgba(56,189,248,0.35)' },
  hudText: { fontSize: 11, fontWeight: '600', color: '#E0F2FE' },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetChip: { flex: 1, paddingVertical: 9, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  presetText: { fontSize: 12.5, fontWeight: '700' },
  footerRow: { flexDirection: 'row', gap: 10 },
  retakeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14, minHeight: 48, borderRadius: 14, borderWidth: 1 },
  retakeText: { fontSize: 13.5, fontWeight: '700' },
  scanWrap: { flex: 1, borderRadius: 14, overflow: 'hidden' },
  scanBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 14 },
  scanText: { fontSize: 14.5, fontWeight: '700', color: '#FFFFFF' },
});
