import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text } from 'react-native';
import { Info } from 'lucide-react-native';
import { TECHNICAL_FIELDS_LABEL } from '../utils/technicalContext';
import { useSupportTheme } from '../hooks/useSupportTheme';

// Transparency for TECHNICAL reports: tell the user exactly which device data is sent.
export function TechnicalNotice() {
  const { C } = useSupportTheme();
  return (
    <View nativeID="support-technical-notice" style={{ flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.control, backgroundColor: C.infoBg }}>
      <Info size={18} color={C.info} />
      <Text style={{ flex: 1, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: C.ink }}>
        Báo cáo lỗi sẽ kèm: {TECHNICAL_FIELDS_LABEL} Không gửi mật khẩu, mã đăng nhập, vị trí hay dữ liệu khuôn mặt.
      </Text>
    </View>
  );
}
