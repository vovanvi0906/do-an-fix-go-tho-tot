import { useState, useCallback } from 'react';
import { Linking } from 'react-native';
import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../auth';

export function useCustomerProfileActions() {
  const router = useRouter();
  const { user, logout, refreshProfile } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (typeof refreshProfile === 'function') {
        refreshProfile();
      }
    }, [])
  );

  const displayName =
    user?.fullName ||
    user?.customerProfile?.fullName ||
    user?.email?.split('@')[0] ||
    'Người dùng FixGo';

  const avatarUrl = user?.avatarUrl || user?.customerProfile?.avatarUrl;

  const handleMenuPress = useCallback((item) => {
    if (item.route) {
      router.push(item.route);
      return;
    }
    if (item.action === 'callHotline') {
      Alert.alert(
        'Tổng đài FixGo 24/7',
        'Kết nối tới tổng đài hỗ trợ 1900.6868?',
        [
          { text: 'Đóng', style: 'cancel' },
          { text: 'Gọi ngay', onPress: () => Linking.openURL('tel:19006868').catch(() => {}) },
        ]
      );
      return;
    }
    if (item.action === 'logout') {
      setShowLogoutModal(true);
    }
  }, [router]);

  const handleLogout = useCallback(async () => {
    try {
      setShowLogoutModal(false);
      await logout();
      router.replace('/(auth)/login');
    } catch {
      router.replace('/(auth)/login');
    }
  }, [logout, router]);

  return {
    user,
    displayName,
    avatarUrl,
    showLogoutModal,
    setShowLogoutModal,
    handleMenuPress,
    handleLogout,
    navigateTo: router.push,
  };
}
