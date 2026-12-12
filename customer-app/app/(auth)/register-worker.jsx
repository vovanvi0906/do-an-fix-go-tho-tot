import { radius, spacing, typography } from '../../src/theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export function validateVietnameseCCCD(cccd) {
  if (!cccd || typeof cccd !== 'string') return false;
  return /^[0-9]{12}$/.test(cccd.trim());
}

export default function RegisterWorkerScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <Ionicons name="hammer-outline" size={48} color="#D97706" />
        </View>
        <Text style={styles.title}>Đăng ký Thợ đối tác FixGo</Text>
        <Text style={styles.description}>
          Đăng ký hồ sơ Thợ đối tác chỉ được thực hiện trên ứng dụng FixGo Thợ chuyên biệt. Trên ứng dụng này, quý khách chỉ có thể đăng ký tài khoản Khách hàng.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.replace('/(auth)/register-customer')}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryBtnText}>Đăng ký tài khoản Khách hàng</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => router.replace('/(auth)/login')}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryBtnText}>Đăng nhập ứng dụng</Text>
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
    backgroundColor: '#FEF3C7',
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
