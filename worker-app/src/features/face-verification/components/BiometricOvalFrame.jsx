import { radius, spacing } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme';
import React, { useEffect, useRef } from 'react';
import { View, Image, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const BiometricOvalFrame = ({ imageUri, isAnalyzing }) => {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isAnalyzing) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(scanAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(scanAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
      return () => animation.stop();
    } else {
      scanAnim.setValue(0);
    }
  }, [isAnalyzing]);

  const translateY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-110, 110],
  });

  return (
    <View nativeID="face-frame-container" style={styles.outerGlow}>
      <View nativeID="face-frame-oval" style={styles.frame}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="person-outline" size={84} color={C.muted} />
          </View>
        )}
        {isAnalyzing && (
          <Animated.View
            style={[styles.scanLine, { transform: [{ translateY }] }]}
          />
        )}
      </View>
    </View>
  );
};

const createStyles = (C) => StyleSheet.create({
  outerGlow: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: C.infoBg,
  },
  frame: {
    width: 240,
    height: 300,
    borderRadius: radius.pill,
    borderWidth: 3,
    borderColor: C.green,
    overflow: 'hidden',
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanLine: {
    position: 'absolute',
    width: '100%',
    height: 3,
    backgroundColor: '#22C55E',
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 6,
  },
});
