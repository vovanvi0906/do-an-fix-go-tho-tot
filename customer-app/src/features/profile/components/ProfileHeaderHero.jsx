import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../../theme';
import { ProfileStatsStrip } from './ProfileStatsStrip';

export function ProfileHeaderHero({ user, displayName, avatarUrl, onEditPress, onSettingsPress }) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const contactText = user?.phone || user?.email || 'Chưa liên kết số điện thoại';
  const hasPhone = typeof user?.phone === 'string' && user.phone.trim().length > 0;
  const rewardPoints = user?.rewardPoints ?? 0;
  const topInset = Math.max(insets.top || 0, Platform.OS === 'android' ? StatusBar.currentHeight || 32 : 14);

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroGradient, { paddingTop: topInset + 14 }]}
      >
        <View style={styles.glowTopRight} />
        <View style={styles.glowBottomLeft} />

        <View style={styles.topBar}>
          <View>
            <Text style={styles.headerTitle}>Cá nhân</Text>
            <Text style={styles.headerSubtitle}>Quản lý tài khoản & tiện ích FixGo</Text>
          </View>
          <TouchableOpacity
            nativeID="btn-profile-header-settings"
            accessibilityRole="button"
            accessibilityLabel="Mở cài đặt"
            activeOpacity={0.75}
            onPress={onSettingsPress}
            style={styles.headerSettingsBtn}
          >
            <Ionicons name="settings-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <TouchableOpacity
        nativeID="profile-header-card"
        activeOpacity={0.85}
        onPress={onEditPress}
        style={[styles.identityCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={styles.identityTopRow}>
          <View style={[styles.avatarRing, { backgroundColor: colors.primaryLight, borderColor: colors.primaryBright }]}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={30} color={colors.primary} />
            )}
          </View>

          <View style={styles.identityInfo}>
            <View style={styles.nameRow}>
              <Text style={[styles.displayName, { color: colors.textDark }]} numberOfLines={1}>{displayName}</Text>
              {hasPhone ? <Ionicons name="checkmark-circle" size={16} color={colors.primary} /> : null}
            </View>
            <Text style={[styles.contactText, { color: colors.textSub }]} numberOfLines={1}>{contactText}</Text>
            <View style={[styles.statusBadge, { backgroundColor: hasPhone ? colors.primaryLight : colors.amberLight }]}>
              <Ionicons
                name={hasPhone ? 'shield-checkmark-outline' : 'alert-circle-outline'}
                size={12}
                color={hasPhone ? colors.primary : colors.amber}
              />
              <Text style={[styles.statusBadgeText, { color: hasPhone ? colors.primary : colors.amber }]}>
                {hasPhone ? 'Khách hàng FixGo' : 'Cần cập nhật SĐT'}
              </Text>
            </View>
          </View>

          <View style={[styles.editCircleBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </View>
        </View>

        <ProfileStatsStrip rewardPoints={rewardPoints} hasPhone={hasPhone} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  heroGradient: { paddingHorizontal: spacing.xl, paddingBottom: 68, overflow: 'hidden' },
  glowTopRight: {
    position: 'absolute', top: -36, right: -28, width: 140, height: 140,
    borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.12)',
  },
  glowBottomLeft: {
    position: 'absolute', bottom: -44, left: -24, width: 120, height: 120,
    borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.08)',
  },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: typography.title.fontSize, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.3 },
  headerSubtitle: { fontSize: typography.caption.fontSize, color: '#E0F2FE', marginTop: spacing.none, fontWeight: '500' },
  headerSettingsBtn: {
    width: 40, height: 40, borderRadius: radius.card, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)',
  },
  identityCard: {
    marginHorizontal: spacing.lg, marginTop: -46, borderRadius: radius.card, padding: spacing.lg, borderWidth: 1,
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 5,
  },
  identityTopRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatarRing: { width: 62, height: 62, borderRadius: 31, borderWidth: 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%' },
  identityInfo: { flex: 1, gap: spacing.xs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  displayName: { fontSize: typography.body.fontSize, fontWeight: '700', flexShrink: 1 },
  contactText: { fontSize: typography.caption.fontSize, fontWeight: '500' },
  statusBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.none, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill },
  statusBadgeText: { fontSize: typography.caption.fontSize, fontWeight: '600' },
  editCircleBtn: { width: 34, height: 34, borderRadius: radius.card, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
