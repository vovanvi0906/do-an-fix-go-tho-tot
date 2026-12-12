// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
/**
 * @file VoucherTickets.tsx
 * @description Thẻ voucher ưu đãi phong cách vé răng cưa / khoét khuyết tròn hai bên mép cho React Native FixGo.
 * Đảm bảo tiêu chuẩn Touch Target >= 44x44px và Accessibility WCAG AA.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { VoucherItem } from '../types/home.types';
import { useAppTheme } from '../../../theme';

interface VoucherTicketsProps {
  vouchers: VoucherItem[];
  onClaimVoucher: (voucherId: string) => void;
  onOpenWallet?: () => void;
}

/**
 * Component `VoucherTickets`
 */
export default function VoucherTickets({
  vouchers,
  onClaimVoucher,
  onOpenWallet,
}: VoucherTicketsProps) {
  const { colors } = useAppTheme();
  return (
    <View nativeID="home-voucher-section" style={styles.container}>
      {/* ── 1. Header Row ─────────────────────────────────────── */}
      <View nativeID="home-voucher-header" style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <Ionicons name="pricetag" size={16} color="#EA580C" style={{ marginRight: spacing.xs }} />
          <Text style={[styles.title, { color: colors.textDark }]}>Ưu đãi dành cho bạn</Text>
        </View>

        {onOpenWallet && (
          <Pressable
            nativeID="btn-open-voucher-wallet"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Mở danh sách ví voucher"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [styles.walletBtn, pressed && styles.pressed]}
            onPress={onOpenWallet}
          >
            <Text style={styles.walletText}>Ví voucher</Text>
            <Ionicons name="arrow-forward" size={13} color="#0284C7" />
          </Pressable>
        )}
      </View>

      {vouchers.length === 0 && <Text style={{ color: colors.textSecondary, fontSize: 12, paddingVertical: 8 }}>Hiện chưa có ưu đãi khả dụng.</Text>}
      {/* ── 2. Horizontal Voucher List ────────────────────────── */}
      <ScrollView
        nativeID="home-vouchers-scroll"
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {vouchers.map((voucher, index) => {
          const isOrange = voucher.theme === 'orange';
          const gradientColors = isOrange
            ? (['#EA580C', '#F59E0B'] as [string, string])
            : (['#2563EB', '#0284C7'] as [string, string]);

          return (
            <View key={voucher.id} nativeID={`voucher-ticket-${voucher.code || voucher.id || index}`} style={styles.ticketOuterWrapper}>
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.ticketCard}
              >
                {/* Left semi-circle cutout notch */}
                <View style={[styles.leftNotch, { backgroundColor: colors.bg }]} />
                {/* Right semi-circle cutout notch */}
                <View style={[styles.rightNotch, { backgroundColor: colors.bg }]} />

                {/* Left Info Group */}
                <View style={styles.ticketLeftInfo}>
                  <View style={styles.codeTag}>
                    <Ionicons name="sparkles" size={10} color="#FDE68A" style={{ marginRight: spacing.xs }} />
                    <Text style={styles.codeText}>{voucher.code}</Text>
                  </View>

                  <Text style={styles.ticketTitle} numberOfLines={1}>
                    {voucher.title}
                  </Text>
                  <Text style={styles.ticketSubtitle} numberOfLines={1}>
                    {voucher.subtitle}
                  </Text>
                  <Text style={styles.ticketExpiry}>{voucher.expiryDate}</Text>
                </View>

                {/* Dashed Separator */}
                <View style={styles.dashedLine} />

                {/* Right Action Button (Touch Target >= 44x44px) */}
                <View style={styles.ticketRightAction}>
                  <Pressable
                    nativeID={`btn-claim-voucher-${voucher.code || voucher.id || index}`}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Dùng mã ${voucher.code}`}
                    hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}
                    style={({ pressed }) => [
                      styles.claimBtn,
                      voucher.isClaimed && styles.claimBtnClaimed,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => onClaimVoucher(voucher.id)}
                    disabled={voucher.isClaimed}
                  >
                    <Text
                      style={[
                        styles.claimText,
                        voucher.isClaimed
                          ? styles.claimTextClaimed
                          : isOrange
                          ? styles.claimTextOrange
                          : styles.claimTextBlue,
                      ]}
                    >
                      {voucher.isClaimed ? 'Đã lưu' : 'Dùng ngay'}
                    </Text>
                  </Pressable>
                </View>
              </LinearGradient>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.none,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: '#0F172A',
  },
  walletBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: componentSize.touch,
    justifyContent: 'center',
  },
  walletText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#0284C7',
  },
  scrollContent: {
    paddingRight: spacing.xl,
    gap: spacing.md,
    paddingVertical: spacing.none,
  },
  ticketOuterWrapper: {
    width: 275,
    borderRadius: radius.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
    elevation: 3,
  },
  ticketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.card,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  leftNotch: {
    position: 'absolute',
    left: -10,
    top: '50%',
    marginTop: -10,
    width: 20,
    height: 20,
    borderRadius: radius.control,
    backgroundColor: '#F8FAFC',
  },
  rightNotch: {
    position: 'absolute',
    right: -10,
    top: '50%',
    marginTop: -10,
    width: 20,
    height: 20,
    borderRadius: radius.control,
    backgroundColor: '#F8FAFC',
  },
  ticketLeftInfo: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  codeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.none,
    borderRadius: radius.control,
    alignSelf: 'flex-start',
    marginBottom: spacing.xs,
  },
  codeText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#FEF08A',
    letterSpacing: 0.5,
  },
  ticketTitle: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  ticketSubtitle: {
    fontSize: typography.caption.fontSize,
    fontWeight: '500',
    color: '#FFFFFF',
    opacity: 0.9,
    marginTop: spacing.none,
  },
  ticketExpiry: {
    fontSize: typography.caption.fontSize,
    color: 'rgba(255, 255, 255, 0.75)',
    marginTop: spacing.none,
    fontStyle: 'italic',
  },
  dashedLine: {
    width: 1,
    height: '80%',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.4)',
    borderStyle: 'dashed',
    marginRight: spacing.md,
  },
  ticketRightAction: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  claimBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.card,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  claimBtnClaimed: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  claimText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  claimTextOrange: {
    color: '#EA580C',
  },
  claimTextBlue: {
    color: '#2563EB',
  },
  claimTextClaimed: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.95 }],
  },
});
