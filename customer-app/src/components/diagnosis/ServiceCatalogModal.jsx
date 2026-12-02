// sizefile-exception: Legacy modal component exceeds line limit; edits scoped strictly to realtime catalog reload.
import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Modal, FlatList, TextInput, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { catalogService } from '../../services/api/catalogService';
import { useCatalogRealtime } from '../../features/services/hooks/useCatalogRealtime';
import { useAppTheme } from '../../theme';

export default function ServiceCatalogModal({ visible, targetId, categoryId, targetName, onClose, onSelectService, busy }) {
  const { colors } = useAppTheme();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    if (query === search) return;
    const timer = setTimeout(() => { setSearch(query); setPage(1); setServices([]); }, 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  useEffect(() => {
    if (!visible || !targetId) return;
    let active = true;
    setLoading(true);
    setError('');
    catalogService.getServicesPage(categoryId, targetId, { page, search }).then(result => {
      if (!active) return;
      const rows = result.items.filter(s => s.isActive && s.targetId === targetId && s.categoryId === categoryId);
      setServices(previous => page === 1 ? rows : [...new Map([...previous, ...rows].map(s => [s.id, s])).values()]);
      setHasMore(result.hasMore);
    }).catch(() => { if (active) setError('Không tải được dịch vụ. Kiểm tra kết nối và thử lại.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [visible, targetId, categoryId, page, search, attempt]);

  useCatalogRealtime(() => {
    setPage(1);
    setAttempt(v => v + 1);
  }, Boolean(visible && targetId));

  const skeleton = (
    <View accessibilityLabel="Đang tải dịch vụ" style={s.skeletonList}>
      {[0, 1, 2].map(i => <View key={i} style={[s.serviceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[s.skeletonLine, { width: '75%', backgroundColor: colors.border }]} />
        <View style={[s.skeletonLine, { width: '95%', height: 10, backgroundColor: colors.border }]} />
        <View style={[s.skeletonLine, { width: '55%', height: 10, backgroundColor: colors.border }]} />
        <View style={[s.priceRow, { borderTopColor: colors.border }]}>
          <View style={[s.skeletonLine, { width: '40%', backgroundColor: colors.border }]} />
          <View style={[s.skeletonAction, { backgroundColor: colors.primaryLight }]} />
        </View>
      </View>)}
    </View>
  );

  const retry = error && (
    <View style={[s.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Ionicons name="cloud-offline-outline" size={32} color={colors.textSub} />
      <Text accessibilityRole="alert" style={[s.emptyMessage, { color: colors.textSub }]}>{error}</Text>
      <Pressable accessibilityRole="button" onPress={() => setAttempt(v => v + 1)} style={[s.retryBtn, { backgroundColor: colors.primaryDeep }]}>
        <Text style={s.selectText}>Thử lại</Text>
      </Pressable>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[s.safeArea, { backgroundColor: colors.bg }]}>
        <KeyboardAvoidingView style={s.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[s.header, { borderBottomColor: colors.border }]}>
            <View style={s.headingRow}>
              <View style={s.headingText}>
                <Text style={[s.eyebrow, { color: colors.primary }]}>FIXGO · DỊCH VỤ</Text>
                <Text accessibilityRole="header" style={[s.title, { color: colors.textDark }]}>Chọn dịch vụ</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng danh sách dịch vụ" onPress={onClose} style={({ pressed }) => [s.closeBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border, opacity: pressed ? 0.6 : 1 }]}>
                <Ionicons name="close" size={23} color={colors.textDark} />
              </Pressable>
            </View>
            <View style={[s.deviceChip, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
              <Text style={[s.deviceName, { color: colors.primary }]}>{targetName || 'Thiết bị đã xác nhận'}</Text>
            </View>
            <View style={[s.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={21} color={colors.textSub} />
              <TextInput accessibilityLabel="Tìm tên dịch vụ" value={query} onChangeText={setQuery} placeholder="Tìm tên dịch vụ" placeholderTextColor={colors.textMuted} returnKeyType="search" style={[s.input, { color: colors.textDark }]} />
              {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Xóa tìm kiếm" onPress={() => setQuery('')} style={s.clearBtn}>
                <Ionicons name="close-circle" size={19} color={colors.textSub} />
              </Pressable>}
            </View>
          </View>

          {loading && !services.length ? skeleton : (
            <FlatList
              style={s.list}
              contentContainerStyle={s.listContent}
              data={services}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              keyExtractor={service => service.id}
              ItemSeparatorComponent={() => <View style={s.separator} />}
              ListHeaderComponent={services.length ? <View style={s.listHeading}>
                <Text style={[s.listTitle, { color: colors.textDark }]}>{search ? 'Kết quả tìm kiếm' : 'Dịch vụ cho thiết bị'}</Text>
                <Text style={[s.count, { color: colors.textSub }]}>{services.length}{hasMore ? '+' : ''} dịch vụ</Text>
              </View> : null}
              renderItem={({ item }) => (
                <Pressable accessibilityRole="button" accessibilityLabel={`Chọn dịch vụ ${item.name}`} disabled={busy} onPress={() => { onClose(); onSelectService(item.id, { manual: true }); }} style={({ pressed }) => [s.serviceCard, { backgroundColor: pressed ? colors.primaryLight : colors.surface, borderColor: pressed ? colors.primary : colors.border, opacity: busy ? 0.6 : 1 }]}>
                  <View style={s.serviceHeading}>
                    <View style={[s.serviceIcon, { backgroundColor: colors.primaryLight }]}><Ionicons name="construct-outline" size={20} color={colors.primary} /></View>
                    <Text style={[s.serviceName, { color: colors.textDark }]}>{item.name}</Text>
                  </View>
                  {!!item.description && <Text numberOfLines={2} style={[s.description, { color: colors.textSub }]}>{item.description}</Text>}
                  <View style={[s.priceRow, { borderTopColor: colors.border }]}>
                    <View style={s.priceInfo}>
                      <Text style={[s.priceCaption, { color: colors.textSub }]}>{item.basePrice == null ? 'Báo giá' : 'Giá từ'}</Text>
                      <Text style={[s.price, { color: colors.textDark }]}>{item.basePrice == null ? 'Sau kiểm tra' : `${Number(item.basePrice).toLocaleString('vi-VN')} đ`}</Text>
                      {item.basePrice != null && <Text style={[s.unit, { color: colors.textSub }]}>/ {item.unit || 'lần'}</Text>}
                    </View>
                    <View style={[s.selectBtn, { backgroundColor: colors.primaryDeep }]}>
                      <Text style={s.selectText}>Chọn dịch vụ</Text>
                      <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                    </View>
                  </View>
                </Pressable>
              )}
              ListEmptyComponent={error ? retry : <View style={[s.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="search-outline" size={32} color={colors.primary} />
                <Text style={[s.emptyTitle, { color: colors.textDark }]}>Chưa có kết quả</Text>
                <Text style={[s.emptyMessage, { color: colors.textSub }]}>Chưa tìm thấy dịch vụ phù hợp. Thử từ khóa khác hoặc đổi thiết bị.</Text>
              </View>}
              ListFooterComponent={services.length ? <View style={s.listFooter}>
                {error ? retry : hasMore ? <Pressable accessibilityRole="button" disabled={loading} onPress={() => setPage(value => value + 1)} style={[s.loadMore, { borderColor: colors.primary, backgroundColor: colors.primaryLight }]}>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>{loading ? 'Đang tải thêm…' : 'Tải thêm dịch vụ'}</Text>
                </Pressable> : null}
              </View> : null}
            />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  safeArea: { flex: 1 },
  body: { flex: 1 },
  header: { padding: 20, paddingTop: 12, gap: 16, borderBottomWidth: 1 },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  headingText: { flex: 1, gap: 5 },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  title: { fontSize: 27, fontWeight: '800' },
  closeBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  deviceChip: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 12, maxWidth: '100%' },
  deviceName: { flexShrink: 1, fontSize: 12.5, fontWeight: '600' },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, paddingLeft: 14, gap: 10, minHeight: 52 },
  input: { flex: 1, fontSize: 14, paddingVertical: 14 },
  clearBtn: { padding: 12 },
  list: { flex: 1 },
  listContent: { padding: 20, paddingTop: 16, paddingBottom: 28 },
  listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 14 },
  listTitle: { flex: 1, fontSize: 13, fontWeight: '700' },
  count: { fontSize: 12 },
  separator: { height: 12 },
  serviceCard: { padding: 16, borderWidth: 1, borderRadius: 18, gap: 12 },
  serviceHeading: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  serviceIcon: { width: 38, height: 38, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  serviceName: { flex: 1, fontSize: 15.5, lineHeight: 22, fontWeight: '700' },
  description: { fontSize: 12.5, lineHeight: 18 },
  priceRow: { paddingTop: 12, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap' },
  priceInfo: { gap: 2 },
  priceCaption: { fontSize: 10.5 },
  price: { fontSize: 17, fontWeight: '800' },
  unit: { fontSize: 10.5 },
  selectBtn: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  selectText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  skeletonList: { padding: 20, gap: 12 },
  skeletonLine: { height: 18, borderRadius: 6 },
  skeletonAction: { width: 116, height: 44, borderRadius: 12 },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 28, alignItems: 'center', gap: 14 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptyMessage: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
  retryBtn: { paddingHorizontal: 24, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  listFooter: { paddingTop: 14 },
  loadMore: { minHeight: 48, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
