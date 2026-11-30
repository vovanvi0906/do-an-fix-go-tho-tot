import React, { useEffect, useRef } from 'react';
import { View, Text, Image, Animated, Easing, Platform, Dimensions, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../../theme';
import type { FocusBox } from '../../../../services/api/aiService';
import { computeCroppedFrameStyle } from '../../hooks/focusFrameMath';
import { SCAN_MESSAGES } from '../../hooks/useAiScanFlow';

interface AiScanScanningStepProps {
  imageUri: string | null;
  focusBox?: FocusBox | null;
  focusImgSize?: { width: number; height: number } | null;
  statusTextIndex: number;
}

const isNative = Platform.OS !== 'web';
const FRAME_SIZE = Math.min(Dimensions.get('window').width - 72, 276);

export function AiScanScanningStep({ imageUri, focusBox, focusImgSize, statusTextIndex }: AiScanScanningStepProps) {
  const { colors } = useAppTheme();
  const laserAnim = useRef(new Animated.Value(0)).current;
  const cropped = computeCroppedFrameStyle(focusBox, focusImgSize, FRAME_SIZE);

  useEffect(() => {
    laserAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: isNative }),
        Animated.timing(laserAnim, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: isNative }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [laserAnim]);

  const laserTranslateY = laserAnim.interpolate({ inputRange: [0, 1], outputRange: [0, cropped.frameH - 30] });

  return (
    <View nativeID="modal-ai-scanning-body" style={s.body}>
      <View nativeID="modal-ai-image-scan-container" style={[s.scanFrame, { width: cropped.frameW, height: cropped.frameH, borderColor: colors.primary }]}>
        {imageUri ? <Image source={{ uri: imageUri }} style={[s.image, cropped.imageStyle]} resizeMode="cover" /> : null}
        <View style={s.scrim} />
        <View style={[s.corner, s.cTL]} />
        <View style={[s.corner, s.cTR]} />
        <View style={[s.corner, s.cBL]} />
        <View style={[s.corner, s.cBR]} />

        <View style={s.liveBadge}>
          <View style={s.liveDot} />
          <Text style={s.liveBadgeText}>AI VISION ĐANG QUÉT</Text>
        </View>

        <Animated.View style={[s.laserBeam, { width: cropped.frameW, transform: [{ translateY: laserTranslateY }] }]}>
          <LinearGradient colors={['rgba(56,189,248,0.02)', 'rgba(56,189,248,0.8)', 'rgba(56,189,248,0.04)']} style={StyleSheet.absoluteFill} />
          <View style={s.laserLine} />
        </Animated.View>
      </View>

      <View nativeID="modal-ai-scan-status-box" style={[s.statusCard, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
        <View style={[s.statusIcon, { backgroundColor: colors.primaryLight }]}>
          <Ionicons name="sparkles" size={15} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.statusText, { color: colors.textDark }]}>{SCAN_MESSAGES[statusTextIndex]}</Text>
          <Text style={[s.statusHint, { color: colors.textSub }]}>Bước {statusTextIndex + 1}/{SCAN_MESSAGES.length} • Vui lòng giữ nguyên màn hình</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  body: { padding: 22, alignItems: 'center', gap: 16 },
  scanFrame: {
    borderRadius: 22, overflow: 'hidden', backgroundColor: '#081224', borderWidth: 1.5,
    shadowColor: '#38BDF8', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 8,
  },
  image: { width: '100%', height: '100%', opacity: 0.9 },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(8,18,36,0.22)' },
  corner: { position: 'absolute', width: 22, height: 22, borderColor: '#38BDF8' },
  cTL: { top: 12, left: 12, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 6 },
  cTR: { top: 12, right: 12, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 6 },
  cBL: { bottom: 12, left: 12, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 6 },
  cBR: { bottom: 12, right: 12, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 6 },
  liveBadge: {
    position: 'absolute', top: 14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(8,18,36,0.78)', borderWidth: 1, borderColor: 'rgba(56,189,248,0.4)',
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#38BDF8' },
  liveBadgeText: { fontSize: 10, fontWeight: '800', color: '#E0F2FE', letterSpacing: 0.5 },
  laserBeam: { position: 'absolute', left: 0, height: 30 },
  laserLine: { position: 'absolute', top: '50%', left: 0, right: 0, height: 2, backgroundColor: '#FFFFFF' },
  statusCard: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1 },
  statusIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statusText: { fontSize: 13, fontWeight: '700' },
  statusHint: { fontSize: 11, marginTop: 1 },
});
