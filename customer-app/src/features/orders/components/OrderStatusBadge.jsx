import React from 'react';
import { Text, View } from 'react-native';
import { useAppTheme } from '../../../theme';
import { radius, spacing, typography } from '../../../theme/tokens';
import { getOrderStatusDisplay } from '../../../utils/orderStatusDisplay';

export function OrderStatusBadge({ status, nativeID }) {
  const { colors: C } = useAppTheme();
  const { label, tone } = getOrderStatusDisplay(status);
  const tones = {
    neutral: [C.textSecondary, C.disabledBg], info: [C.info, C.infoBg],
    warning: [C.warning, C.warningBg], success: [C.success, C.successBg], danger: [C.text, C.dangerBg],
  };
  const [color, backgroundColor] = tones[tone];
  return <View nativeID={nativeID} accessibilityLabel={`Trạng thái đơn hàng: ${label}`}
    style={{ alignSelf: 'flex-start', flexShrink: 1, borderRadius: radius.control,
      paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor }}>
    <Text style={{ ...typography.caption, color, fontWeight: '600', flexShrink: 1 }}>{label}</Text>
  </View>;
}
