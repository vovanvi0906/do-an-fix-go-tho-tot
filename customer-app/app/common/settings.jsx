import { radius, spacing, typography } from '../../src/theme/tokens';
import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { ThemeModeSelector, useAppTheme } from '../../src/theme';
import {
  SettingsHeader,
  SettingsRow,
  SettingsSectionCard,
  useCustomerSettings,
} from '../../src/features/settings';

export default function CustomerSettingsScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const {
    settings, loading, saving, permissionBusy, errorMessage,
    locationMeta, mediaMeta, gpsEnabled,
    toggleSetting, handlePermissionPress, confirmClearCache,
  } = useCustomerSettings();
  const appVersion = Constants.expoConfig?.version || '1.0.0';

  return (
    <SafeAreaView nativeID="customer-settings-screen" style={[styles.safeArea, { backgroundColor: colors.canvas }]} edges={['top']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <SettingsHeader onBack={() => router.back()} saving={saving} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {errorMessage ? (
          <View style={[styles.errorBanner, { backgroundColor: colors.dangerLight }]}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text style={[styles.errorText, { color: colors.danger }]}>{errorMessage}</Text>
          </View>
        ) : null}

        <ThemeModeSelector sectionTitle="Giao diện" style={styles.themeBlock} />

        <SettingsSectionCard title="Thông báo & Trải nghiệm">
          <SettingsRow
            nativeID="switch-order-updates" type="switch" icon="notifications-outline"
            iconColor={colors.primary} iconBg={colors.primaryLight}
            title="Cập nhật đơn hàng" subtitle="Báo trạng thái tìm thợ và tiến độ xử lý"
            value={settings.orderUpdates} disabled={loading}
            onValueChange={(val) => toggleSetting('orderUpdates', val)}
          />
          <SettingsRow
            nativeID="switch-promotions" type="switch" icon="pricetag-outline"
            iconColor={colors.amber} iconBg={colors.amberLight}
            title="Ưu đãi & FixCoins" subtitle="Nhận thông báo mã giảm giá mới"
            value={settings.promotions} disabled={loading}
            onValueChange={(val) => toggleSetting('promotions', val)}
          />
          <SettingsRow
            nativeID="switch-sound" type="switch" icon="volume-high-outline"
            iconColor={colors.indigo} iconBg={colors.indigoLight}
            title="Âm thanh & Rung" subtitle="Phát âm báo khi có cập nhật trong ứng dụng"
            value={settings.soundEnabled} disabled={loading}
            onValueChange={(val) => toggleSetting('soundEnabled', val)}
          />
          <SettingsRow
            nativeID="switch-auto-locate" type="switch" icon="locate-outline"
            iconColor={colors.teal} iconBg={colors.tealLight}
            title="Tự động định vị khu vực" subtitle="Gợi ý thợ gần vị trí hiện tại khi mở app"
            value={settings.autoLocate} disabled={loading}
            onValueChange={(val) => toggleSetting('autoLocate', val)}
          />
        </SettingsSectionCard>

        <SettingsSectionCard title="Quyền truy cập thiết bị">
          <SettingsRow
            nativeID="btn-perm-location" icon="location-outline"
            iconColor={colors.emerald} iconBg={colors.emeraldLight}
            title="Vị trí (GPS)"
            subtitle={gpsEnabled === false ? 'GPS thiết bị đang tắt' : 'Tìm thợ chính xác quanh bạn'}
            badgeText={locationMeta.label} badgeTone={locationMeta.granted ? 'success' : 'neutral'}
            disabled={permissionBusy} onPress={() => handlePermissionPress('location')}
          />
          <SettingsRow
            nativeID="btn-perm-media" icon="images-outline"
            iconColor={colors.primary} iconBg={colors.primaryLight}
            title="Thư viện ảnh" subtitle="Chụp và tải ảnh sự cố cho thợ hoặc AI"
            badgeText={mediaMeta.label} badgeTone={mediaMeta.granted ? 'success' : 'neutral'}
            disabled={permissionBusy} onPress={() => handlePermissionPress('media')}
          />
        </SettingsSectionCard>

        <SettingsSectionCard title="Bảo mật & Dữ liệu">
          <SettingsRow
            nativeID="btn-settings-reset-password" icon="lock-closed-outline"
            iconColor={colors.indigo} iconBg={colors.indigoLight}
            title="Đặt lại mật khẩu" subtitle="Khôi phục hoặc đổi mật khẩu qua OTP"
            onPress={() => router.push('/(auth)/forgot-password')}
          />
          <SettingsRow
            nativeID="btn-settings-clear-cache" icon="trash-outline"
            iconColor={colors.danger} iconBg={colors.dangerLight}
            title="Xóa bộ nhớ đệm tạm" subtitle="Làm mới dữ liệu đơn hàng lưu cục bộ"
            onPress={confirmClearCache}
          />
        </SettingsSectionCard>

        <Text style={[styles.footerVersion, { color: colors.textMuted }]}>FixGo Customer • Phiên bản {appVersion}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  themeBlock: { marginBottom: spacing.lg },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, marginBottom: spacing.md, borderRadius: radius.control },
  errorText: { flex: 1, fontSize: typography.caption.fontSize, fontWeight: '500' },
  footerVersion: { textAlign: 'center', fontSize: typography.caption.fontSize, marginTop: spacing.xs },
});
