import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, Easing, Platform, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '../../../theme';
import { aiBannerStyles as s } from './AiBanner.styles';

interface AiBannerProps {
  onScanPress: () => void;
}

const isNative = Platform.OS !== 'web';
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const CAPABILITIES = [
  { icon: 'aperture-outline', label: 'Nhận diện thiết bị' },
  { icon: 'construct-outline', label: 'Đề xuất dịch vụ' },
  { icon: 'pricetag-outline', label: 'Báo giá minh bạch' },
] as const;

export default function AiBanner({ onScanPress }: AiBannerProps) {
  const { isDark } = useAppTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const laserAnim = useRef(new Animated.Value(-16)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const laserLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, { toValue: 16, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: isNative }),
        Animated.timing(laserAnim, { toValue: -16, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: isNative }),
      ])
    );
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(2400),
        Animated.timing(shimmerAnim, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: isNative }),
        Animated.timing(shimmerAnim, { toValue: 0, duration: 0, useNativeDriver: isNative }),
      ])
    );
    laserLoop.start();
    shimmerLoop.start();
    return () => {
      laserLoop.stop();
      shimmerLoop.stop();
    };
  }, [laserAnim, shimmerAnim]);

  const shimmerX = shimmerAnim.interpolate({ inputRange: [0, 1], outputRange: [-90, 320] });
  const bgColors: [string, string, string] = isDark
    ? ['#0B1324', '#0F2544', '#0C3B66']
    : ['#0F172A', '#0C3B66', '#0369A1'];

  const handlePress = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onScanPress();
  };

  return (
    <LinearGradient nativeID="home-ai-scan-banner" colors={bgColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.card}>
      <View style={s.ambientGlowTop} />
      <View style={s.ambientGlowBottom} />

      <View nativeID="home-ai-banner-header" style={s.topRow}>
        <View style={s.leftCol}>
          <View style={s.visionPill}>
            <Ionicons name="hardware-chip-outline" size={12} color="#38BDF8" />
            <Text style={s.visionText}>FIXGO AI VISION</Text>
          </View>
          <Text style={s.title}>Chụp ảnh để AI đề xuất dịch vụ</Text>
          <Text style={s.subtitle}>
            AI hỗ trợ nhận diện thiết bị, phân tích dấu hiệu và tìm đúng dịch vụ nhanh hơn.
          </Text>
        </View>

        <View style={s.reticleBox}>
          <View style={[s.corner, s.cTL]} />
          <View style={[s.corner, s.cTR]} />
          <View style={[s.corner, s.cBL]} />
          <View style={[s.corner, s.cBR]} />
          <Animated.View style={[s.miniLaser, { transform: [{ translateY: laserAnim }] }]} />
          <Ionicons name="aperture-outline" size={24} color="#38BDF8" />
        </View>
      </View>

      <AnimatedPressable
        nativeID="btn-capture-ai-diagnose"
        accessible
        accessibilityRole="button"
        accessibilityLabel="Bắt đầu quét ảnh để AI đề xuất dịch vụ"
        onPressIn={() => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: isNative, speed: 45 }).start()}
        onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: isNative, friction: 5 }).start()}
        onPress={handlePress}
        style={[s.ctaWrap, { transform: [{ scale: scaleAnim }] }]}
      >
        <LinearGradient colors={['#0EA5E9', '#0284C7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.ctaGradient}>
          <Animated.View pointerEvents="none" style={[s.shimmerBeam, { transform: [{ translateX: shimmerX }, { rotate: '-22deg' }] }]}>
            <LinearGradient colors={['transparent', 'rgba(255,255,255,0.45)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <Ionicons name="scan-circle-outline" size={20} color="#FFFFFF" />
          <Text style={s.ctaText}>Bắt đầu quét</Text>
          <Ionicons name="arrow-forward" size={16} color="#E0F2FE" />
        </LinearGradient>
      </AnimatedPressable>

      <View style={s.capRow}>
        {CAPABILITIES.map((item) => (
          <View key={item.label} style={s.capItem}>
            <Ionicons name={item.icon} size={13} color="#38BDF8" />
            <Text style={s.capText}>{item.label}</Text>
          </View>
        ))}
      </View>
    </LinearGradient>
  );
}
