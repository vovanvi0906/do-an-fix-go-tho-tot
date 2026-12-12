import { radius, spacing, typography } from '../../src/theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function WorkerLoginScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <Ionicons name="construct-outline" size={48} color="#0084FF" />
        </View>
        <Text style={styles.title}>Kênh Đối tác FixGo Thợ</Text>
        <Text style={styles.description}>
          Ứng dụng này chỉ phục vụ người dùng Khách hàng. Đối tác Thợ sửa chữa vui lòng sử dụng ứng dụng FixGo Thợ chuyên dụng để nhận việc và quản lý đơn hàng.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.replace('/(auth)/login')}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryBtnText}>Đăng nhập Khách hàng</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => router.replace('/(auth)/register-customer')}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryBtnText}>Tạo tài khoản Khách hàng mới</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.section,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.section,
  },
  title: {
    fontSize: typography.title.fontSize,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  description: {
    fontSize: typography.body.fontSize,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: typography.body.lineHeight,
    marginBottom: spacing.xxl,
  },
  primaryBtn: {
    width: '100%',
    height: 50,
    backgroundColor: '#0084FF',
    borderRadius: radius.control,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: typography.body.fontSize, fontWeight: 'bold' },
  secondaryBtn: {
    width: '100%',
    height: 50,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#0F172A', fontSize: typography.body.fontSize, fontWeight: '600' },
});
