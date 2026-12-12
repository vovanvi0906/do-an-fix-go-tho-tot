import { spacing, typography } from '../../../src/theme/tokens';
import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { ThemeModeSelector, useAppTheme } from '../../../src/theme';
import {
  ProfileHeaderHero,
  ProfileMenuSection,
  LogoutConfirmModal,
  buildAccountMenuItems,
  buildPreferenceMenuItems,
  useCustomerProfileActions,
} from '../../../src/features/profile';

export default function CustomerProfileScreen() {
  const { colors } = useAppTheme();
  const {
    user, displayName, avatarUrl, showLogoutModal,
    setShowLogoutModal, handleMenuPress, handleLogout, navigateTo,
  } = useCustomerProfileActions();

  const appVersion = Constants.expoConfig?.version || '1.0.0';
  const accountItems = useMemo(() => buildAccountMenuItems(colors), [colors]);
  const preferenceItems = useMemo(() => buildPreferenceMenuItems(colors), [colors]);
  const logoutItems = useMemo(() => [{
    id: 'logout',
    nativeID: 'btn-profile-open-logout',
    icon: 'log-out-outline',
    iconColor: colors.danger,
    iconBg: colors.dangerLight,
    title: 'Đăng xuất',
    subtitle: 'Thoát khỏi phiên đăng nhập hiện tại',
    action: 'logout',
  }], [colors]);

  return (
    <View nativeID="profile-screen-container" style={[styles.screen, { backgroundColor: colors.canvas }]}>
      <StatusBar style="light" />
      <ScrollView
        nativeID="profile-scroll-container"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ProfileHeaderHero
          user={user}
          displayName={displayName}
          avatarUrl={avatarUrl}
          onEditPress={() => navigateTo('/(user)/profile/edit')}
          onSettingsPress={() => navigateTo('/common/settings')}
        />
        <ProfileMenuSection
          title="Tài khoản & Tiện ích"
          containerID="profile-menu-container"
          items={accountItems}
          onItemPress={handleMenuPress}
        />
        <ThemeModeSelector sectionTitle="Giao diện" style={styles.themeSection} />
        <ProfileMenuSection
          title="Cài đặt & Hỗ trợ"
          containerID="profile-settings-container"
          items={preferenceItems}
          onItemPress={handleMenuPress}
        />
        <ProfileMenuSection
          containerID="profile-logout-container"
          items={logoutItems}
          onItemPress={handleMenuPress}
          danger
        />
        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          FixGo Customer • Phiên bản {appVersion}
        </Text>
      </ScrollView>

      <LogoutConfirmModal
        visible={showLogoutModal}
        onCancel={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: spacing.xxl },
  themeSection: { marginHorizontal: spacing.lg, marginBottom: spacing.lg },
  versionText: { textAlign: 'center', fontSize: typography.caption.fontSize, marginTop: spacing.xs, fontWeight: '500' },
});
