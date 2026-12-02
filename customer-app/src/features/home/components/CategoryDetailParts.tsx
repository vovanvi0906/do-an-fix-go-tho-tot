import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { CategoryItem, SubServiceItem } from './CategoryDetailModal';

interface ServiceCardProps {
  item: any;
  category: CategoryItem;
  colors: any;
  styles: any;
  onSelectSubService: (subService: SubServiceItem) => void;
}

export function CategoryServiceCard({
  item,
  category,
  colors,
  styles,
  onSelectSubService,
}: ServiceCardProps) {
  const unit = item.unit || (category as any).unit || 'lần';
  const priceLabel = item.basePrice != null
    ? `${Number(item.basePrice).toLocaleString('vi-VN')} đ / ${unit}`
    : 'Báo giá sau kiểm tra';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.serviceCard,
        pressed && { borderColor: colors.primary, opacity: 0.9 },
      ]}
      onPress={() =>
        onSelectSubService({
          id: item.id,
          name: item.name,
          basePrice: item.basePrice != null ? Number(item.basePrice) : undefined,
          unit,
          categorySlug: category.slug,
          categoryName: category.name,
          categoryId: category.id,
          targetId: item.targetId,
          targetName: item.targetName,
        })
      }
    >
      <View style={styles.cardLeft}>
        <Text style={styles.serviceName} numberOfLines={2}>{item.name}</Text>
        <View style={styles.badgeRow}>
          {item.targetName ? <Text style={styles.targetBadge}>#{item.targetName}</Text> : null}
          <Text style={styles.priceText}>{priceLabel}</Text>
        </View>
      </View>
      <View style={styles.bookBtn}>
        <Text style={styles.bookBtnText}>Đặt</Text>
        <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
      </View>
    </Pressable>
  );
}

export function CategorySkeletonList({ styles }: { styles: any }) {
  return (
    <View style={styles.skeletonWrap}>
      {[0, 1, 2, 3].map((idx) => (
        <View key={idx} style={styles.skeletonCard}>
          <View style={{ flex: 1 }}>
            <View style={styles.skeletonTitle} />
            <View style={styles.skeletonSub} />
          </View>
          <View style={styles.skeletonBtn} />
        </View>
      ))}
    </View>
  );
}

interface EmptyStateProps {
  hasFilter: boolean;
  onResetFilter: () => void;
  colors: any;
  styles: any;
}

export function CategoryEmptyState({ hasFilter, onResetFilter, colors, styles }: EmptyStateProps) {
  return (
    <View style={styles.emptyBox}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name="search-outline" size={24} color={colors.textSub} />
      </View>
      <Text style={styles.emptyTitle}>Chưa tìm thấy dịch vụ</Text>
      <Text style={styles.emptyText}>
        {hasFilter
          ? 'Thử đổi từ khóa tìm kiếm hoặc chọn nhóm thiết bị khác.'
          : 'Danh mục này hiện chưa có dịch vụ khả dụng.'}
      </Text>
      {hasFilter ? (
        <Pressable onPress={onResetFilter} style={styles.resetFilterBtn}>
          <Text style={styles.resetFilterText}>Xem tất cả dịch vụ</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
