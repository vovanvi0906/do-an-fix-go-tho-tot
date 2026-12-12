import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';

// Bundled artwork renders offline; the scan remains a separate animated layer.
const appliancePhoto = require('../../../../assets/images/ai-scan-ac-photo.png');

export default function AiScanPreview({ active = true }: { active?: boolean }) {
  const progress = useRef(new Animated.Value(0)).current;
  // Wait for the OS preference before starting any motion.
  const [reduceMotion, setReduceMotion] = useState(true);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');

  useEffect(() => {
    let mounted = true;
    let preferenceChanged = false;
    const motionSubscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      preferenceChanged = true;
      setReduceMotion(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted && !preferenceChanged) setReduceMotion(value);
    }).catch(() => {});
    const appSubscription = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => {
      mounted = false;
      motionSubscription.remove();
      appSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!active || !foreground || reduceMotion) {
      progress.setValue(0.5);
      return;
    }
    progress.setValue(0);
    const timing = (toValue: number) => Animated.timing(progress, {
      toValue, duration: 2400, easing: Easing.inOut(Easing.sin),
      useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    const loop = Animated.loop(Animated.sequence([timing(1), Animated.delay(250), timing(0), Animated.delay(250)]));
    loop.start();
    return () => loop.stop();
  }, [active, foreground, reduceMotion, progress]);

  return (
    <View style={s.preview} testID="ai-scan-preview" pointerEvents="none" accessible accessibilityLabel="Ảnh minh họa máy lạnh trong khung quét AI">
      <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image source={appliancePhoto} resizeMode="cover" style={s.photo} />
        <LinearGradient colors={['rgba(7,18,34,0.25)', 'transparent', 'rgba(7,18,34,0.65)']} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
        <Svg width="100%" height="100%" viewBox="0 0 360 170" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
          <Path d="M30 0V170M60 0V170M90 0V170M120 0V170M150 0V170M180 0V170M210 0V170M240 0V170M270 0V170M300 0V170M330 0V170M0 25H360M0 55H360M0 85H360M0 115H360M0 145H360" stroke="#67E8F9" strokeWidth="0.5" opacity="0.1" />
          <Path d="M17 54H23M17 64H20M17 74H23M17 84H20M17 94H23M17 104H20M17 114H23M337 54H343M340 64H343M337 74H343M340 84H343M337 94H343M340 104H343M337 114H343" stroke="#7DD3FC" strokeWidth="1" opacity="0.5" />
          <Path d="M77 66H102L119 83M265 111H289L300 122" stroke="#A5F3FC" strokeWidth="0.7" opacity="0.55" fill="none" />
          <Circle cx="119" cy="83" r="2" fill="#CFFAFE" />
          <Circle cx="265" cy="111" r="2" fill="#CFFAFE" />
          <Circle cx="119" cy="83" r="6" stroke="#67E8F9" strokeWidth="0.7" fill="none" opacity="0.6" />
          <Circle cx="265" cy="111" r="6" stroke="#67E8F9" strokeWidth="0.7" fill="none" opacity="0.6" />
        </Svg>
        <View style={s.badge}><View style={s.chip}><View style={s.chipCore} /></View><Text style={s.badgeText}>FIXGO VISION</Text></View>
        <Text style={s.example}>Ảnh minh họa</Text>
        <View style={s.target}>
          <View style={[s.corner, s.topLeft]} /><View style={[s.corner, s.topRight]} />
          <View style={[s.corner, s.bottomLeft]} /><View style={[s.corner, s.bottomRight]} />
          <Animated.View testID="ai-scan-beam" style={[s.beam, { opacity: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.55, 1, 0.55] }), transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 78] }) }] }]}>
            <LinearGradient colors={['transparent', 'rgba(34,211,238,0.24)']} style={s.trail} />
            <LinearGradient colors={['rgba(103,232,249,0)', '#67E8F9', '#ECFEFF', '#67E8F9', 'rgba(103,232,249,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.laser} />
          </Animated.View>
        </View>
        <View style={s.legend}><View style={s.legendMark} /><Text style={s.legendText}>Nhận diện thiết bị · Gợi ý dịch vụ</Text></View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // Override the bundled image's intrinsic dimensions so cover uses the preview bounds.
  photo: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  preview: { height: 170, borderRadius: 12, overflow: 'hidden', backgroundColor: '#102136', borderWidth: 1, borderColor: 'rgba(103,232,249,0.35)' },
  badge: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(8,28,44,0.9)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(103,232,249,0.35)' },
  chip: { width: 11, height: 11, borderWidth: 1, borderColor: '#67E8F9', borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  chipCore: { width: 3, height: 3, backgroundColor: '#A5F3FC' },
  badgeText: { color: '#CFFAFE', fontSize: 9, fontWeight: '700', letterSpacing: 1.3 },
  example: { position: 'absolute', right: 12, top: 16, color: '#B8CDDD', fontSize: 10 },
  target: { position: 'absolute', width: '76%', height: 100, left: '12%', top: 35, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(103,232,249,0.13)', borderRadius: 6 },
  corner: { position: 'absolute', width: 16, height: 16, borderColor: '#67E8F9' },
  topLeft: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 6 },
  topRight: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 6 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 6 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 6 },
  beam: { position: 'absolute', top: 0, left: 3, right: 3, height: 22 },
  trail: { flex: 1 },
  laser: { height: 1.5, shadowColor: '#22D3EE', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  legend: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendMark: { width: 4, height: 4, backgroundColor: '#7DD3FC', borderRadius: 2 },
  legendText: { fontSize: 10, color: '#D2E5F3', fontWeight: '500' },
});
