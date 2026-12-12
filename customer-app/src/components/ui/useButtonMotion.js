import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Platform } from 'react-native';

const useNativeDriver = Platform.OS !== 'web';

export function useButtonMotion({ blocked, shimmer, active, width }) {
  const scale = useRef(new Animated.Value(1)).current;
  const sweep = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const shimmerScale = useMemo(() => Animated.multiply(scale,
    breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.018] })), [scale, breath]);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');

  useEffect(() => {
    let mounted = true;
    let changed = false;
    const preference = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true;
      setReduceMotion(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted && !changed) setReduceMotion(value);
    }).catch(() => {});
    const app = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => { mounted = false; preference.remove(); app.remove(); };
  }, []);

  const enabled = !blocked && active && foreground && !reduceMotion;
  useEffect(() => {
    if (!enabled) { scale.stopAnimation(); scale.setValue(1); }
    return () => scale.stopAnimation();
  }, [enabled, scale]);

  useEffect(() => {
    sweep.setValue(0);
    if (!enabled || !shimmer || !width) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(sweep, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver, isInteraction: false }),
      Animated.delay(900),
      Animated.timing(sweep, { toValue: 0, duration: 0, useNativeDriver, isInteraction: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [enabled, shimmer, width, sweep]);

  useEffect(() => {
    breath.setValue(0);
    if (!enabled || !shimmer) return;
    const timing = toValue => Animated.timing(breath, {
      toValue, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver, isInteraction: false,
    });
    const loop = Animated.loop(Animated.sequence([timing(1), timing(0)]));
    loop.start();
    return () => loop.stop();
  }, [enabled, shimmer, breath]);

  const pressIn = () => {
    if (!enabled) return;
    Animated.timing(scale, { toValue: 0.94, duration: 100, easing: Easing.out(Easing.quad), useNativeDriver }).start();
  };
  const pressOut = () => {
    if (!enabled) return;
    Animated.spring(scale, { toValue: 1, stiffness: 320, damping: 19, mass: 0.7, useNativeDriver }).start();
  };
  return { scale: shimmer ? shimmerScale : scale, sweep, breath, pressIn, pressOut, showShimmer: enabled && shimmer };
}
