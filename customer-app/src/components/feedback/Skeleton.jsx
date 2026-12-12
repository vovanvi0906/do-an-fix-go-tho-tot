import React from 'react';
import { View } from 'react-native';
import { useAppTheme } from '../../theme';
import { radius, spacing } from '../../theme/tokens';

// A static skeleton also respects reduced motion without an asynchronous preference flash.
export function Skeleton({ width = '100%', height = spacing.lg, style }) {
  const { colors: C } = useAppTheme();
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[{ width, height, borderRadius: radius.compact, backgroundColor: C.border }, style]} />;
}
