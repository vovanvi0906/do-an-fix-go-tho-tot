import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { radius, spacing, typography } from '../../../theme/tokens';
import { Button } from '../../../components/ui/Button';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { FeedbackState } from '../../../components/feedback/FeedbackState';
import { useServiceList } from '../hooks/useServiceList';
import type { BackendService } from '../../../services/api/catalogService';

export default function ServiceListScreen() {
  const router = useRouter();
  const { voucherCode } = useLocalSearchParams<{ voucherCode?: string }>();
  const { colors: C } = useAppTheme();
  const { search, setSearch, items, total, loading, error, hasMore, refresh, loadMore } = useServiceList();
  const book = (service: BackendService) => router.push({
    pathname: '/(user)/booking/create-booking',
    params: {
      serviceId: service.id, serviceName: service.name,
      categoryId: service.categoryId || service.category?.id || '',
      categoryName: service.category?.name || '', targetId: service.targetId || '',
      basePrice: service.basePrice != null ? String(service.basePrice) : '',
      ...(voucherCode ? { voucherCode } : {}),
    },
  });
  const skeleton = <View style={s.skeleton} accessibilityLabel="Đang tải dịch vụ">
    {[0, 1, 2].map(key => <Skeleton key={key} height={128} />)}
  </View>;

  return <SafeAreaView style={[s.root, { backgroundColor: C.canvas }]} edges={['top', 'bottom']}>
    <View style={s.header}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Quay lại" style={s.back}>
        <Ionicons name="arrow-back" size={24} color={C.text} />
      </Pressable>
      <Text accessibilityRole="header" style={[typography.section, { color: C.text }]}>Tất cả dịch vụ</Text>
    </View>
    <View style={[s.search, { borderColor: C.controlBorder, backgroundColor: C.surface }]}>
      <Ionicons name="search-outline" size={20} color={C.textMuted} />
      <TextInput value={search} onChangeText={setSearch} placeholder="Tìm dịch vụ bạn cần..."
        accessibilityLabel="Tìm dịch vụ" placeholderTextColor={C.textMuted}
        style={[s.input, { color: C.text }]} returnKeyType="search" />
    </View>
    <Text style={[s.count, { color: C.textSecondary }]}>{loading ? 'Đang tải danh sách...' : `${total} dịch vụ`}</Text>
    <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={s.list}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => <View style={[s.card, { backgroundColor: C.surface, borderColor: C.border }]}>
        {!!item.category?.name && <Text style={[typography.caption, { color: C.brand }]}>{item.category.name}</Text>}
        <Text style={[typography.label, { color: C.text }]}>{item.name}</Text>
        {!!item.description && <Text numberOfLines={2} style={[typography.caption, { color: C.textSecondary }]}>{item.description}</Text>}
        <View style={s.row}>
          <Text style={[typography.label, s.price, { color: C.text }]}>
            {item.basePrice != null && Number.isFinite(Number(item.basePrice))
              ? `${Number(item.basePrice).toLocaleString('vi-VN')} đ/${item.unit || 'lần'}` : 'Liên hệ báo giá'}
          </Text>
          <Button onPress={() => book(item)} accessibilityLabel={`Đặt dịch vụ ${item.name}`}>Đặt ngay</Button>
        </View>
      </View>}
      ListEmptyComponent={loading ? skeleton : !error ? <FeedbackState title="Không tìm thấy dịch vụ"
        description={search.trim() ? 'Thử từ khóa khác để tìm dịch vụ phù hợp.' : 'Danh sách dịch vụ hiện chưa có dữ liệu.'} /> : null}
      ListFooterComponent={error ? <FeedbackState error title="Chưa tải được dịch vụ" description={error}
        actionText="Thử lại" onAction={items.length ? loadMore : refresh} />
        : items.length > 0 && (loading ? skeleton : hasMore ? <Button secondary onPress={loadMore}>Xem thêm dịch vụ</Button> : null)}
    />
  </SafeAreaView>;
}

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  search: { marginHorizontal: spacing.lg, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radius.control },
  input: { ...typography.body, flex: 1, minHeight: 52, paddingVertical: spacing.md },
  count: { ...typography.caption, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.section, gap: spacing.md },
  card: { borderWidth: 1, borderRadius: radius.card, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' },
  price: { flexGrow: 1 },
  skeleton: { gap: spacing.md },
});
