// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
/**
 * @file PopularServicesCarousel.tsx
 * @description Carousel dịch vụ phổ biến vuốt ngang (Horizontal Snap Scroll).
 * Bố cục hiển thị trọn vẹn thông tin (Giá niêm yết, Thời gian có mặt sau 15p, Đánh giá),
 * Nút Đặt ngay và nút "Xem tất cả dịch vụ" đạt chuẩn Touch Target 44x44px WCAG AA.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ServiceItem } from '../types/home.types';
import { useAppTheme } from '../../../theme';

interface PopularServicesCarouselProps {
  services: ServiceItem[];
  onBookService: (service: ServiceItem) => void;
  onViewAll?: () => void;
}

/**
 * Component `PopularServicesCarousel`
 */
export default function PopularServicesCarousel({
  services,
  onBookService,
  onViewAll,
}: PopularServicesCarouselProps) {
  const { colors } = useAppTheme();
  return (
    <View nativeID="home-popular-services-section" style={styles.container}>
      {/* ── 1. Header Row ─────────────────────────────────────── */}
      <View nativeID="home-popular-services-header" style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.textDark }]}>Dịch vụ phổ biến</Text>
          <Text style={[styles.subtitle, { color: colors.textSub }]}>Giá tham khảo từ danh mục dịch vụ</Text>
        </View>

        {onViewAll && (
          <Pressable
            nativeID="btn-view-all-services"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Xem tất cả dịch vụ"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [styles.viewAllBtn, pressed && styles.pressedEffect]}
            onPress={onViewAll}
          >
            <Text style={styles.viewAllText}>Xem tất cả</Text>
            <Ionicons name="arrow-forward" size={13} color="#0284C7" />
          </Pressable>
        )}
      </View>

      {services.length === 0 && <Text>Chưa có dữ liệu dịch vụ. Vui lòng tải lại.</Text>}
      {/* ── 2. Horizontal Scroll Cards (Tránh cắt cụt nội dung) ─ */}
      <ScrollView
        nativeID="home-popular-services-scroll"
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        decelerationRate="fast"
      >
        {services.map((service, index) => (
          <Pressable
            key={service.id}
            nativeID={`popular-service-card-${service.id || index}`}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Dịch vụ ${service.name}, giá ${service.basePrice.toLocaleString('vi-VN')} đồng`}
            style={({ pressed }) => [
              styles.serviceCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.cardPressedEffect,
            ]}
            onPress={() => onBookService(service)}
          >
            {/* Image Banner, Tag & Arrival Time Chip */}
            <View style={styles.imageContainer}>
              <Image source={{ uri: service.imageUrl }} style={styles.serviceImage} />
              {service.tag && (
                <View style={styles.tagBadge}>
                  <Text style={styles.tagText}>{service.tag}</Text>
                </View>
              )}
              <View style={styles.arrivalChip}>
                <Ionicons name="flash" size={10} color="#0284C7" style={{ marginRight: spacing.xs }} />
                <Text style={styles.arrivalText}>Thời gian tùy vị trí</Text>
              </View>
            </View>

            {/* Content Details */}
            <View style={styles.cardContent}>
              {/* Category & Rating */}
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={11} color="#F59E0B" />
                <Text style={styles.ratingText}>{service.reviewsCount > 0 ? service.rating.toFixed(1) : 'Chưa có đánh giá'}</Text>
                {service.reviewsCount > 0 && <Text style={styles.reviewsText}>({service.reviewsCount})</Text>}
                <Text style={styles.dotSeparator}>•</Text>
                <Text style={styles.categoryName} numberOfLines={1}>
                  {service.categoryName}
                </Text>
              </View>

              {/* Service Full Name */}
              <Text style={[styles.serviceName, { color: colors.textDark }]} numberOfLines={2}>
                {service.name}
              </Text>

              {/* Price & Action Button */}
              <View style={styles.priceRow}>
                <View style={styles.priceCol}>
                  <Text style={[styles.pricePrefix, { color: colors.textSub }]}>Giá niêm yết:</Text>
                  <Text style={[styles.priceValue, { color: colors.textDark }]}>
                    {service.basePrice.toLocaleString('vi-VN')}
                    <Text style={styles.priceUnit}> đ/{service.unit}</Text>
                  </Text>
                </View>

                {/* Touch Target 44x44px Button Đặt ngay */}
                <Pressable
                  nativeID={`btn-book-service-${service.id || index}`}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Đặt ngay dịch vụ ${service.name}`}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={({ pressed }) => [styles.bookNowBtn, pressed && styles.pressedEffect]}
                  onPress={() => onBookService(service)}
                >
                  <Text style={styles.bookNowText}>Đặt ngay</Text>
                  <Ionicons name="chevron-forward" size={12} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
          </Pressable>
        ))}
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
  title: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: typography.caption.fontSize,
    color: '#64748B',
    marginTop: spacing.none,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: componentSize.touch,
    justifyContent: 'center',
  },
  viewAllText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#0284C7',
  },
  scrollContent: {
    paddingRight: spacing.xl,
    gap: spacing.md,
    paddingVertical: spacing.none,
  },
  serviceCard: {
    width: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 120,
    borderRadius: radius.control,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    marginBottom: spacing.sm,
  },
  serviceImage: {
    width: '100%',
    height: '100%',
  },
  tagBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.compact,
  },
  tagText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  arrivalChip: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.compact,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  arrivalText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#0284C7',
  },
  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  ratingText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#334155',
    marginLeft: spacing.none,
  },
  reviewsText: {
    fontSize: typography.caption.fontSize,
    color: '#64748B',
    marginLeft: spacing.none,
  },
  dotSeparator: {
    fontSize: typography.caption.fontSize,
    color: '#CBD5E1',
    marginHorizontal: spacing.xs,
  },
  categoryName: {
    fontSize: typography.caption.fontSize,
    color: '#64748B',
    flex: 1,
  },
  serviceName: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: typography.caption.lineHeight,
    marginBottom: spacing.sm,
    minHeight: 36,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: spacing.sm,
  },
  priceCol: {
    flex: 1,
  },
  pricePrefix: {
    fontSize: typography.caption.fontSize,
    color: '#64748B',
    fontWeight: '500',
  },
  priceValue: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#0284C7',
  },
  priceUnit: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
    color: '#64748B',
  },
  bookNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0284C7',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.control,
    minHeight: 36,
    gap: spacing.none,
  },
  bookNowText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pressedEffect: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  cardPressedEffect: {
    opacity: 0.94,
    transform: [{ scale: 0.98 }],
  },
});
