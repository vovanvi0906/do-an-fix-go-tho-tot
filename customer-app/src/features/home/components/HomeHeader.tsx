// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
/**
 * @file HomeHeader.tsx
 * @description Header Gradient xanh công nghệ cho Trang Chủ FixGo Mobile.
 * Tuân thủ quy tắc 60-30-10, tích hợp nút Cứu hộ khẩn cấp tinh tế trên Header,
 * Pill FixCoins gọn gàng (loại bỏ +Nhận), không dùng banner đỏ gào thét.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  Modal,
  FlatList,
  Linking,
} from 'react-native';
import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { UserProfile } from '../types/home.types';
import { useAppTheme } from '../../../theme';

interface HomeHeaderProps {
  user: UserProfile;
  searchQuery: string;
  selectedDistrict: string;
  unreadNotificationsCount?: number;
  onSearchChange: (q: string) => void;
  onDistrictChange: (district: string) => void;
  onOpenNotifications?: () => void;
}

const DISTRICT_LIST = [
  'Q. Bình Thạnh, TP.HCM',
  'Quận 1, TP.HCM',
  'Quận 3, TP.HCM',
  'Quận Phú Nhuận, TP.HCM',
  'Quận 7, TP.HCM',
  'TP. Thủ Đức, TP.HCM',
  'Quận Tân Bình, TP.HCM',
  'Quận 10, TP.HCM',
  'Quận Gò Vấp, TP.HCM',
];

const HOTLINE_NUMBER = '19006868';
const HOTLINE_DISPLAY = '1900.6868';

/**
 * Component `HomeHeader`
 */
export default function HomeHeader({
  user,
  searchQuery,
  selectedDistrict,
  unreadNotificationsCount = 1,
  onSearchChange,
  onDistrictChange,
  onOpenNotifications,
}: HomeHeaderProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const [isDistrictModalOpen, setIsDistrictModalOpen] = useState(false);
  const [isRewardsModalOpen, setIsRewardsModalOpen] = useState(false);

  const handleCallHotline = () => {
    Alert.alert(
      'Hotline Cứu hộ khẩn cấp 24/7',
      `Bạn có muốn kết nối trực tiếp đến tổng đài ${HOTLINE_DISPLAY} để điều phối thợ xử lý sự cố gấp (sau 15 phút)?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Gọi ngay',
          onPress: () => {
            Linking.openURL(`tel:${HOTLINE_NUMBER}`).catch(() => {
              Alert.alert('Thông báo', `Vui lòng bấm gọi số: ${HOTLINE_DISPLAY}`);
            });
          },
        },
      ]
    );
  };

  return (
    <LinearGradient
      nativeID="home-header-container"
      colors={[colors.homeGradient[0], colors.homeGradient[1]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[styles.container, { paddingTop: Math.max(insets.top, 16) }]}
    >
      {/* ── 1. Top Row: Greeting, District Selector & Action Icons ── */}
      <View nativeID="home-header-top-row" style={styles.topRow}>
        {/* Left: Greeting & District Dropdown */}
        <View style={styles.topLeftGroup}>
          <Text style={styles.greetingText}>
            Xin chào, <Text style={styles.greetingName}>{user?.fullName || 'Nguyễn Văn An'}</Text> 👋
          </Text>

          <Pressable
            nativeID="home-header-btn-district"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Khu vực hiện tại: ${selectedDistrict || 'Chọn khu vực'}. Chạm để đổi khu vực.`}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [
              styles.districtSelector,
              pressed && styles.pressedEffect,
            ]}
            onPress={() => setIsDistrictModalOpen(true)}
          >
            <Ionicons name="location-sharp" size={13} color="#FFFFFF" style={{ marginRight: spacing.xs }} />
            <Text style={styles.districtText} numberOfLines={1}>
              {selectedDistrict || 'Chọn khu vực'}
            </Text>
            <Ionicons name="chevron-down" size={13} color="#E0F2FE" style={{ marginLeft: spacing.xs }} />
          </Pressable>
        </View>

        {/* Right Actions: [0 FixCoins] [📞 Hotline] [🔔] */}
        <View style={styles.topRightGroup}>
          {/* Pill Điểm thưởng FixCoins (Nền đen mờ Sky-950, icon vàng hổ phách, chữ trắng) */}
          <Pressable
            nativeID="home-header-btn-rewards"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Số dư: ${user?.rewardPoints ?? 0} FixCoins. Chạm để xem thể lệ và đổi voucher.`}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            style={({ pressed }) => [
              styles.rewardsPill,
              pressed && styles.pressedEffect,
            ]}
            onPress={() => setIsRewardsModalOpen(true)}
          >
            <Ionicons name="sparkles" size={12} color="#F59E0B" style={{ marginRight: spacing.xs }} />
            <Text style={styles.rewardsText}>{user?.rewardPoints ?? 0} FixCoins</Text>
          </Pressable>

          {/* Nút Cứu hộ khẩn cấp tinh tế (Phone Icon đỏ san hô) */}
          <Pressable
            nativeID="home-header-btn-hotline"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Gọi cứu hộ khẩn cấp ${HOTLINE_DISPLAY}`}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [
              styles.hotlineBtn,
              pressed && styles.pressedEffect,
            ]}
            onPress={handleCallHotline}
          >
            <Ionicons name="call" size={17} color="#EF4444" />
          </Pressable>

          {/* Chuông thông báo */}
          <Pressable
            nativeID="home-header-btn-notifications"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={
              unreadNotificationsCount > 0
                ? `Thông báo: Có ${unreadNotificationsCount} tin mới.`
                : 'Thông báo'
            }
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [
              styles.bellBtn,
              pressed && styles.pressedEffect,
            ]}
            onPress={onOpenNotifications}
          >
            <Ionicons name="notifications-outline" size={19} color="#FFFFFF" />
            {unreadNotificationsCount > 0 && <View style={styles.redDot} />}
          </Pressable>
        </View>
      </View>

      {/* ── 2. Search Bar: Input nền trắng phẳng tinh tế (Touch Target 46px) ─ */}
      <View nativeID="home-header-search-bar" style={[styles.searchContainer, { backgroundColor: colors.surface }]}>
        <Ionicons name="search" size={18} color={colors.primary} style={styles.searchIcon} />
        <TextInput
          nativeID="input-search-service"
          accessible={true}
          accessibilityLabel="Ô tìm kiếm dịch vụ sửa chữa"
          style={[styles.searchInput, { color: colors.textDark }]}
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="Bạn cần dịch vụ gì hôm nay?"
          placeholderTextColor={colors.textSub}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <Pressable
            nativeID="btn-clear-home-search"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Xóa nội dung tìm kiếm"
            onPress={() => onSearchChange('')}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [styles.clearSearchBtn, pressed && styles.pressedEffect]}
          >
            <Ionicons name="close-circle" size={18} color="#94A3B8" />
          </Pressable>
        )}
      </View>

      {/* ── Modal chọn khu vực (District Picker) ─────────────────── */}
      <Modal
        nativeID="modal-district-picker"
        visible={isDistrictModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDistrictModalOpen(false)}
      >
        <Pressable nativeID="modal-district-overlay" style={styles.modalOverlay} onPress={() => setIsDistrictModalOpen(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn khu vực phục vụ</Text>
              <Pressable
                nativeID="btn-close-district-modal"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Đóng cửa sổ chọn khu vực"
                onPress={() => setIsDistrictModalOpen(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={({ pressed }) => [pressed && styles.pressedEffect]}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>

            <FlatList
              data={DISTRICT_LIST}
              keyExtractor={(item) => item}
              showsVerticalScrollIndicator={false}
              renderItem={({ item, index }) => {
                const isSelected = item === selectedDistrict;
                return (
                  <Pressable
                    nativeID={`district-item-${index}`}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Khu vực ${item}${isSelected ? ', Đang được chọn' : ''}`}
                    style={({ pressed }) => [
                      styles.districtItem,
                      isSelected && styles.districtItemSelected,
                      pressed && styles.pressedEffect,
                    ]}
                    onPress={() => {
                      onDistrictChange(item);
                      setIsDistrictModalOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.districtItemText,
                        isSelected && styles.districtItemTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                    {isSelected && <Ionicons name="checkmark-circle" size={20} color="#0284C7" />}
                  </Pressable>
                );
              }}
            />
          </View>
        </Pressable>
      </Modal>

      {/* ── Modal Thể Lệ & Đổi Thưởng FixCoins ────────────────────── */}
      <Modal
        nativeID="modal-rewards-info"
        visible={isRewardsModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsRewardsModalOpen(false)}
      >
        <Pressable nativeID="modal-rewards-overlay" style={styles.modalOverlay} onPress={() => setIsRewardsModalOpen(false)}>
          <View nativeID="modal-rewards-card" style={styles.rewardsModalCard}>
            <View style={styles.rewardsModalHeader}>
              <View style={styles.rewardsIconWrap}>
                <Ionicons name="sparkles" size={20} color="#F59E0B" />
              </View>
              <Text style={styles.rewardsModalTitle}>Ví FixCoins & Ưu Đãi Thành Viên</Text>
              <Pressable
                nativeID="btn-close-rewards-modal"
                onPress={() => setIsRewardsModalOpen(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>

            {/* Số dư hiện tại */}
            <View nativeID="rewards-balance-box" style={styles.rewardsBalanceBox}>
              <Text style={styles.balanceLabel}>Số dư FixCoins của bạn</Text>
              <Text style={styles.balanceNumber}>
                {user?.rewardPoints ?? 0} <Text style={styles.balanceUnit}>xu</Text>
              </Text>
            </View>

            {/* Cách tích điểm */}
            <Text style={styles.rulesSectionTitle}>🎁 Cách tích lũy thêm FixCoins:</Text>
            <View style={styles.rulesList}>
              <View style={styles.ruleItem}>
                <Text style={styles.ruleBullet}>•</Text>
                <Text style={styles.ruleText}>Hoàn thành 1 đơn sửa chữa: <Text style={styles.ruleHighlight}>+20 FixCoins</Text></Text>
              </View>
              <View style={styles.ruleItem}>
                <Text style={styles.ruleBullet}>•</Text>
                <Text style={styles.ruleText}>Đánh giá thợ 5 sao sau đơn: <Text style={styles.ruleHighlight}>+10 FixCoins</Text></Text>
              </View>
              <View style={styles.ruleItem}>
                <Text style={styles.ruleBullet}>•</Text>
                <Text style={styles.ruleText}>Giới thiệu bạn bè đăng ký: <Text style={styles.ruleHighlight}>+50 FixCoins</Text></Text>
              </View>
            </View>

            <Pressable
              nativeID="btn-redeem-rewards"
              style={({ pressed }) => [styles.rewardsActionBtn, pressed && styles.pressedEffect]}
              onPress={() => {
                setIsRewardsModalOpen(false);
                Alert.alert('Ví Voucher', 'Tích đủ 50 FixCoins để đổi mã giảm giá 30.000đ khi đặt lịch!');
              }}
            >
              <Text style={styles.rewardsActionBtnText}>Khám phá mã giảm giá</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  topLeftGroup: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  greetingText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '500',
    color: '#E0F2FE',
    marginBottom: spacing.none,
  },
  greetingName: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
  districtSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.none,
    alignSelf: 'flex-start',
    minHeight: 26,
  },
  districtText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
    maxWidth: 150,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rewardsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(8, 47, 73, 0.35)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.20)',
    minHeight: 36,
  },
  rewardsText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  hotlineBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.card,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 4,
    elevation: 3,
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.card,
    backgroundColor: 'rgba(8, 47, 73, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.20)',
  },
  redDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },

  // Search Container
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.card,
    paddingHorizontal: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    fontWeight: '500',
    color: '#0F172A',
    paddingVertical: spacing.none,
    height: 46,
  },
  clearSearchBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedEffect: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },

  // Modal khu vực
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalContent: {
    width: '100%',
    maxHeight: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.card,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: spacing.sm,
  },
  modalTitle: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: '#0F172A',
  },
  districtItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.control,
    minHeight: componentSize.touch,
  },
  districtItemSelected: {
    backgroundColor: '#F0F9FF',
  },
  districtItemText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '500',
    color: '#334155',
  },
  districtItemTextSelected: {
    fontWeight: '700',
    color: '#0284C7',
  },

  // Rewards Modal
  rewardsModalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.card,
    padding: spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 8,
  },
  rewardsModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  rewardsIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.card,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardsModalTitle: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    marginLeft: spacing.sm,
  },
  rewardsBalanceBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: radius.card,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: spacing.lg,
  },
  balanceLabel: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: spacing.xs,
  },
  balanceNumber: {
    fontSize: typography.display.fontSize,
    fontWeight: '700',
    color: '#B45309',
  },
  balanceUnit: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: '#D97706',
  },
  rulesSectionTitle: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: spacing.sm,
  },
  rulesList: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ruleBullet: {
    fontSize: typography.caption.fontSize,
    color: '#0284C7',
    marginRight: spacing.xs,
    fontWeight: '700',
  },
  ruleText: {
    fontSize: typography.caption.fontSize,
    color: '#475569',
    flex: 1,
  },
  ruleHighlight: {
    fontWeight: '700',
    color: '#D97706',
  },
  rewardsActionBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: spacing.md,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: componentSize.touch,
  },
  rewardsActionBtnText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
