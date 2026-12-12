import React from 'react';
import { View, Text, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '../../../theme';
import AiScanButton from './AiScanButton';
import { createAiBannerStyles } from './AiBanner.styles';
import { iconSize } from '../../../theme/tokens';
import AiScanPreview from './AiScanPreview';

interface AiBannerProps { onScanPress: () => void; active?: boolean }

export default function AiBanner({ onScanPress, active = true }: AiBannerProps) {
  const { colors } = useAppTheme();
  const s = createAiBannerStyles(colors);
  const handlePress = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onScanPress();
  };
  return (
    <View nativeID="home-ai-scan-banner" style={s.card}>
      <View pointerEvents="none" style={s.ambient} />
      <View nativeID="home-ai-banner-header" style={s.heading}>
        <View style={s.icon}><Ionicons name="scan-outline" size={iconSize.large} color={colors.brand} /></View>
        <View style={s.copy}>
          <Text accessibilityRole="header" style={s.title}>Tìm dịch vụ bằng ảnh</Text>
          <Text style={s.subtitle}>AI gợi ý thiết bị trong ảnh. Bạn xác nhận và chọn dịch vụ phù hợp.</Text>
        </View>
      </View>
      <AiScanPreview active={active} />
      <AiScanButton onPress={handlePress} active={active} />
      <Text style={s.caption}>Kết quả gợi ý không thay thế việc kiểm tra trực tiếp của thợ.</Text>
    </View>
  );
}
