import { spacing, typography } from '../../../src/theme/tokens';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function ThngkThunhpVScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Màn hình: Thống kê Thu nhập & Ví</Text>
      <Text style={styles.subtitle}>Báo cáo doanh thu ngày, tuần, tháng và rút tiền</Text>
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
