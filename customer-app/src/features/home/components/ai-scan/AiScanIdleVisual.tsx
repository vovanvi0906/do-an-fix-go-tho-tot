import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
import { useButtonMotion } from '../../../../components/ui/useButtonMotion';

export function AiScanIdleVisual() {
  const motion = useButtonMotion({ active: true, blocked: false, shimmer: true, width: 180 });
  return <LinearGradient colors={['#091625', '#102E47', '#0A1B2D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
    style={s.scene} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height="100%" viewBox="0 0 360 172" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Path d="M0 28H360M0 58H360M0 88H360M0 118H360M0 148H360M30 0V172M60 0V172M90 0V172M120 0V172M150 0V172M180 0V172M210 0V172M240 0V172M270 0V172M300 0V172M330 0V172" stroke="#67E8F9" strokeWidth="0.5" opacity="0.09" />
      <Path d="M16 38V20H34M326 20H344V38M16 134V152H34M326 152H344V134" stroke="#67E8F9" opacity="0.6" strokeWidth="1.5" fill="none" />
      <Path d="M60 87H102L120 69M240 105L258 87H300" stroke="#38BDF8" opacity="0.3" strokeWidth="1" fill="none" />
      <Circle cx="60" cy="87" r="3" fill="#67E8F9" opacity="0.6" /><Circle cx="300" cy="87" r="3" fill="#67E8F9" opacity="0.6" />
    </Svg>
    <Text style={s.label}>FIXGO VISION</Text>
    <Animated.View style={[s.orbit, { transform: [{ rotate: motion.sweep.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
      <Svg width="150" height="150" viewBox="0 0 150 150">
        <Circle cx="75" cy="75" r="69" stroke="#38BDF8" opacity="0.2" strokeWidth="1" fill="none" />
        <Circle cx="75" cy="75" r="69" stroke="#67E8F9" strokeWidth="2" strokeDasharray="44 173" strokeLinecap="round" fill="none" />
        <Circle cx="75" cy="75" r="55" stroke="#60A5FA" opacity="0.4" strokeWidth="1" strokeDasharray="2 8" fill="none" />
      </Svg>
    </Animated.View>
    <Animated.View style={{ transform: [{ scale: motion.scale }] }}>
      <LinearGradient colors={['#1D4ED8', '#0E7490']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.camera}>
        <Ionicons name="camera-outline" size={38} color="#E0F7FF" />
        <View style={s.sparkle}><Ionicons name="sparkles" size={13} color="#A5F3FC" /></View>
      </LinearGradient>
    </Animated.View>
    <View style={[s.device, { left: '13%', top: 45 }]}><Ionicons name="snow-outline" size={18} color="#93C5FD" /></View>
    <View style={[s.device, { right: '13%', bottom: 32 }]}><Ionicons name="flash-outline" size={18} color="#67E8F9" /></View>
  </LinearGradient>;
}

const s = StyleSheet.create({
  scene: { height: 172, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(103,232,249,0.24)', alignItems: 'center', justifyContent: 'center' },
  label: { position: 'absolute', top: 12, left: 14, fontSize: 9, fontWeight: '700', letterSpacing: 1.6, color: '#91BED6' },
  orbit: { position: 'absolute', alignSelf: 'center', top: 11, width: 150, height: 150 },
  camera: { width: 76, height: 76, borderRadius: 24, borderWidth: 1, borderColor: '#38BDF8', alignItems: 'center', justifyContent: 'center' },
  sparkle: { position: 'absolute', top: -7, right: -7, width: 25, height: 25, borderRadius: 9, borderWidth: 1, borderColor: '#38BDF8', backgroundColor: '#12364F', alignItems: 'center', justifyContent: 'center' },
  device: { position: 'absolute', width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(125,211,252,0.25)', backgroundColor: '#122E45', alignItems: 'center', justifyContent: 'center' },
});
