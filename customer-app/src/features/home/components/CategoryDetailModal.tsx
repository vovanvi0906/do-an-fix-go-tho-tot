import React, { useMemo } from 'react';
import { View, Text, Modal, Pressable, TextInput, ScrollView, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { CategoryItem } from '../types/home.types';
import { useCategoryDetailModal } from '../hooks/useCategoryDetailModal';
import { useAppTheme } from '../../../theme';
import { createCategoryDetailStyles } from './CategoryDetailModal.styles';
import { CategoryEmptyState, CategoryServiceCard, CategorySkeletonList } from './CategoryDetailParts';

export type { CategoryItem };

export interface SubServiceItem {
  id: string;
  name: string;
  basePrice?: number;
  unit?: string;
  categorySlug: string;
  categoryName: string;
  categoryId?: string;
  targetId?: string;
  targetName?: string;
}

interface CategoryDetailModalProps {
  visible: boolean;
  category: CategoryItem | null;
  onClose: () => void;
  onSelectSubService: (subService: SubServiceItem) => void;
}

export const CategoryDetailModal: React.FC<CategoryDetailModalProps> = ({
  visible, category, onClose, onSelectSubService,
}) => {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 16);
  const styles = useMemo(() => createCategoryDetailStyles(colors, bottomInset, isDark), [colors, bottomInset, isDark]);
  const { targets, selectedTargetId, setSelectedTargetId, searchQuery, setSearchQuery, filteredServices, totalCount, loading } =
    useCategoryDetailModal(category, visible);

  if (!category) return null;

  const hasFilter = selectedTargetId !== 'ALL' || searchQuery.trim().length > 0;
  const resetFilter = () => {
    setSelectedTargetId('ALL');
    setSearchQuery('');
  };

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdropDismiss} onPress={onClose} />
        <View nativeID="category-detail-sheet" style={styles.sheet}>
          <View style={styles.dragHandle} />
          <View style={styles.header}>
            <View style={styles.headerMeta}>
              <Text style={styles.eyebrow}>FIXGO · DANH MỤC DỊCH VỤ</Text>
              <Text style={styles.title} numberOfLines={1}>{category.name}</Text>
              <Text style={styles.subtitle}>{targets.length} nhóm thiết bị · {filteredServices.length} dịch vụ</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng danh mục" onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textDark} />
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm kiếm dịch vụ, thiết bị..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
            />
            {searchQuery.length > 0 ? (
              <Pressable accessibilityLabel="Xóa từ khóa" onPress={() => setSearchQuery('')} style={styles.clearBtn}>
                <Ionicons name="close-circle" size={18} color={colors.textSub} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsWrap} contentContainerStyle={styles.chipsContent}>
            <Pressable
              style={[styles.chip, selectedTargetId === 'ALL' && styles.chipActive]}
              onPress={() => setSelectedTargetId('ALL')}
            >
              <Text style={[styles.chipText, selectedTargetId === 'ALL' && styles.chipTextActive]}>
                Tất cả ({totalCount})
              </Text>
            </Pressable>
            {targets.map((tgt) => (
              <Pressable
                key={tgt.id}
                style={[styles.chip, selectedTargetId === tgt.id && styles.chipActive]}
                onPress={() => setSelectedTargetId(tgt.id)}
              >
                <Text style={[styles.chipText, selectedTargetId === tgt.id && styles.chipTextActive]}>{tgt.name}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {loading ? (
            <CategorySkeletonList styles={styles} />
          ) : (
            <FlatList
              style={styles.list}
              data={filteredServices}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <CategoryServiceCard
                  item={item}
                  category={category}
                  colors={colors}
                  styles={styles}
                  onSelectSubService={onSelectSubService}
                />
              )}
              ListEmptyComponent={
                <CategoryEmptyState hasFilter={hasFilter} onResetFilter={resetFilter} colors={colors} styles={styles} />
              }
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default CategoryDetailModal;
