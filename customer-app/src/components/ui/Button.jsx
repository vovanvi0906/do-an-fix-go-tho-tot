import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme } from '../../theme';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';
import { useButtonMotion } from './useButtonMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({ children, onPress, variant = 'primary', secondary = false,
  disabled = false, loading = false, shimmer = false, active = true,
  accessibilityLabel, nativeID, style, ...props }) {
  const { colors: C } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const blocked = disabled || loading;
  useEffect(() => { if (blocked) setPressed(false); }, [blocked]);
  const [width, setWidth] = useState(0);
  const motion = useButtonMotion({ blocked, shimmer, active, width });
  const kind = secondary ? 'secondary' : variant;
  const solid = kind === 'primary' || kind === 'danger';
  const foreground = blocked ? C.disabledText : solid ? C.onBrand : C.brand;
  const background = blocked ? C.disabledBg : kind === 'danger' ? C.danger : solid ? C.brand : C.surface;
  return <AnimatedPressable {...props} nativeID={nativeID} accessibilityRole="button"
    accessibilityLabel={accessibilityLabel || (typeof children === 'string' ? children : undefined)}
    accessibilityState={{ disabled: blocked, busy: loading }} disabled={blocked} onPress={onPress}
    onPressIn={event => { setPressed(true); motion.pressIn(); props.onPressIn?.(event); }}
    onPressOut={event => { setPressed(false); motion.pressOut(); props.onPressOut?.(event); }}
    onLayout={event => {
      if (shimmer) setWidth(event.nativeEvent.layout.width);
      props.onLayout?.(event);
    }}
    onFocus={event => { setFocused(true); props.onFocus?.(event); }}
    onBlur={event => { setFocused(false); setPressed(false); motion.pressOut(); props.onBlur?.(event); }}
    style={[{ minHeight: componentSize.button, paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md, borderRadius: radius.control, borderWidth: componentSize.border,
      borderColor: focused ? C.focus : kind === 'secondary' ? C.controlBorder : background,
      backgroundColor: pressed && !blocked && kind === 'primary' ? C.brandPressed : background,
      alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm,
      ...(focused ? { borderWidth: componentSize.focus } : {}) },
      typeof style === 'function' ? style({ pressed }) : style,
      { transform: [{ scale: motion.scale }], ...(shimmer ? { overflow: 'hidden' } : {}) }]}>
    {motion.showShimmer && <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFillObject, { borderRadius: radius.control, borderWidth: 2, borderColor: '#E0F7FF',
        opacity: motion.breath.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.85] }) }]} />}
    {motion.showShimmer && <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: -30, bottom: -30, left: -90, width: 90,
        transform: [{ translateX: motion.sweep.interpolate({ inputRange: [0, 1], outputRange: [0, width + 180] }) }, { rotate: '20deg' }] }}>
      <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.65)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    </Animated.View>}
    <Text style={[typography.label, { color: foreground, textAlign: 'center', flexShrink: 1 }]}>{children}</Text>
    {loading && <ActivityIndicator accessibilityElementsHidden importantForAccessibility="no" size={iconSize.small} color={foreground} />}
  </AnimatedPressable>;
}
