import { spacing, typography } from '../../../src/theme/tokens';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function HsThScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Màn hình: Hồ sơ Thợ</Text>
      <Text style={styles.subtitle}>Đánh giá sao, chứng chỉ nghề, cài đặt bán kính nhận việc</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: spacing.xl,
  },
  title: {
    fontSize: typography.section.fontSize,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.caption.fontSize,
    color: '#64748B',
    textAlign: 'center',
  },
});
