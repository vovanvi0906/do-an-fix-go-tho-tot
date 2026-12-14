import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { coordinateFrom } from '../../../services/api/routingService';
import { useAppTheme } from '../../../theme';
import { componentSize, spacing } from '../../../theme/tokens';

export function customerLocationUrl(lat, lng) {
  const point = coordinateFrom(lat, lng);
  if (!point) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${point.latitude},${point.longitude}`)}`;
}

export function CustomerLocationLink({ lat, lng }) {
  const { colors: C } = useAppTheme();
  const [error, setError] = useState('');
  const url = customerLocationUrl(lat, lng);
  if (!url) return null;

  return (
    <View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Xem điểm nhận thợ trên Google Maps"
        accessibilityHint="Mở tọa độ điểm nhận thợ đã lưu trong đơn hàng"
        style={{ minHeight: componentSize.touch, justifyContent: 'center', paddingVertical: spacing.sm }}
        onPress={async () => {
          try {
            await Linking.openURL(url);
            setError('');
          } catch {
            setError('Chưa mở được Google Maps. Vui lòng thử lại.');
          }
        }}
      >
        <Text style={{ color: C.info, textDecorationLine: 'underline' }}>
          Xem điểm nhận thợ trên Google Maps
        </Text>
      </Pressable>
      {!!error && <Text accessibilityRole="alert" style={{ color: C.danger }}>{error}</Text>}
    </View>
  );
}
