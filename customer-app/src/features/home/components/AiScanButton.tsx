import React, { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useButtonMotion } from '../../../components/ui/useButtonMotion';

/** The hero action has its own visual treatment, independent of ordinary buttons. */
export default function AiScanButton({ onPress, active, label = 'Chụp hoặc chọn ảnh',
  nativeID = 'btn-capture-ai-diagnose', accessibilityLabel = 'Bắt đầu quét ảnh để AI đề xuất dịch vụ',
  iconName = 'camera',
}: { onPress: () => void; active: boolean; label?: string; nativeID?: string; accessibilityLabel?: string;
  iconName?: keyof typeof Ionicons.glyphMap }) {
  const [width, setWidth] = useState(0);
  const motion = useButtonMotion({ blocked: false, shimmer: true, active, width });
  const size = Math.max(width, 360) * 1.2;
  return <Animated.View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ transform: [{ scale: motion.scale }] }}>
    {motion.showShimmer && <Animated.View pointerEvents="none" style={[s.glow, {
      opacity: motion.breath.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.75] }),
    }]} />}
    <View style={s.frame}>
      {motion.showShimmer && <Animated.View pointerEvents="none" style={{
        position: 'absolute', width: size, height: size, left: (width - size) / 2, top: (68 - size) / 2,
        transform: [{ rotate: motion.sweep.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}>
        <LinearGradient colors={['#2563EB', '#2563EB', '#22D3EE', '#ECFEFF', '#22D3EE', '#2563EB']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>}
      <Pressable nativeID={nativeID} accessibilityRole="button"
        accessibilityLabel={accessibilityLabel} onPress={onPress}
        onPressIn={motion.pressIn} onPressOut={motion.pressOut}
        style={({ pressed }) => [s.button, pressed && { opacity: 0.9 }]}>
        <LinearGradient colors={['#1D4ED8', '#2563EB', '#0891B2']} locations={[0, 0.52, 1]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {motion.showShimmer && <Animated.View pointerEvents="none" style={[s.shine, {
          transform: [{ translateX: motion.sweep.interpolate({ inputRange: [0, 1], outputRange: [-100, width + 100] }) }, { rotate: '20deg' }],
        }]}>
          <LinearGradient colors={['transparent', 'rgba(165,243,252,0.5)', 'transparent']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>}
        <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.camera, {
          transform: [{ rotate: motion.breath.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '6deg'] }) },
            { translateY: motion.breath.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) }],
        }]}><Ionicons name={iconName} size={25} color="#FFFFFF" /></Animated.View>
        <Text style={s.label}>{label}</Text>
        <View style={s.arrow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </View>
      </Pressable>
    </View>
  </Animated.View>;
}

const s = StyleSheet.create<{
  glow: ViewStyle; frame: ViewStyle; button: ViewStyle; camera: ViewStyle;
  label: TextStyle; arrow: ViewStyle; shine: ViewStyle;
}>({
  glow: { ...StyleSheet.absoluteFillObject, borderRadius: 18, backgroundColor: '#0EA5E9', shadowColor: '#22D3EE', shadowOpacity: 0.9, shadowRadius: 18, shadowOffset: { width: 0, height: 3 }, transform: [{ scaleX: 1.025 }, { scaleY: 1.18 }] },
  frame: { padding: 2, borderRadius: 17, backgroundColor: '#38BDF8', overflow: 'hidden' },
  button: { minHeight: 64, borderRadius: 15, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  camera: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, flexShrink: 1, color: '#FFFFFF', fontSize: 16, lineHeight: 23, fontWeight: '700' },
  arrow: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(2,34,70,0.22)', alignItems: 'center', justifyContent: 'center' },
  shine: { position: 'absolute', left: 0, top: -30, bottom: -30, width: 90 },
});
