// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { radius, spacing, typography } from '../../../src/theme/tokens';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { orderStorage } from '../../../src/services/storage/orderStorage';
import { useAppTheme } from '../../../src/theme';

const FILTERS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'ORDER', label: 'Đơn hàng' },
  { key: 'PAYMENT', label: 'Thanh toán' },
];

const STATUS_TITLE = {
  SEARCHING_WORKER: 'Đã tiếp nhận yêu cầu đặt dịch vụ',
  MATCHED: 'Đã tìm được thợ cho bạn',
  WORKER_EN_ROUTE: 'Người thợ đang đến',
  ARRIVED: 'Người thợ đã đến địa điểm',
  IN_PROGRESS: 'Công việc đang được thực hiện',
  AWAITING_ACCEPTANCE: 'Công việc đang chờ bạn nghiệm thu',
  AWAITING_PAYMENT: 'Đơn hàng đang chờ thanh toán',
  COMPLETED: 'Công việc đã hoàn thành',
  PAID: 'Thanh toán đã được xác nhận',
  CANCELLED: 'Đơn hàng đã được hủy',
};

function groupLabel(dateStr, now) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Trước đó';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.round((today - target) / 86400000);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Hôm qua';
  return 'Trước đó';
}

export default function CustomerNotificationsScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const [filter, setFilter] = useState('ALL');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await orderStorage.getAllOrders();
      setOrders(Array.isArray(list) ? list : []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const grouped = useMemo(() => {
    const now = new Date();
    const list = [...orders]
      .sort((a, b) => Date.parse(b.updatedAt || b.createdAt) - Date.parse(a.updatedAt || a.createdAt))
      .filter((o) => {
        if (filter === 'PAYMENT') return o.status === 'AWAITING_PAYMENT' || o.status === 'PAID' || o.payment?.status === 'PAID';
        return true;
      });
    const buckets = { 'Hôm nay': [], 'Hôm qua': [], 'Trước đó': [] };
    list.forEach((o) => {
      buckets[groupLabel(o.updatedAt || o.createdAt, now)].push(o);
    });
    return Object.entries(buckets).filter(([, items]) => items.length > 0);
  }, [orders, filter]);

  return (
    <SafeAreaView nativeID="notifications-screen-container" style={[styles.container, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textDark }]}>Thông báo</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 46 }} contentContainerStyle={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[
                styles.chip,
                { backgroundColor: colors.surface, borderColor: colors.border },
                active && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
            >
              <Text style={[styles.chipText, { color: colors.textSub }, active && styles.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: spacing.xxxl }} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          {!grouped.length ? (
            <View style={styles.emptyBox}>
              <Ionicons name="notifications-off-outline" size={36} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textDark }]}>Chưa có thông báo</Text>
              <Text style={[styles.emptyDesc, { color: colors.textSub }]}>Các cập nhật về đơn hàng và thanh toán sẽ xuất hiện tại đây.</Text>
            </View>
          ) : (
            grouped.map(([sectionTitle, items]) => (
              <View key={sectionTitle} style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textSub }]}>{sectionTitle}</Text>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {items.map((o, idx) => {
                    const st = String(o.status || '').toUpperCase();
                    const isPay = st === 'AWAITING_PAYMENT' || st === 'PAID';
                    return (
                      <TouchableOpacity
                        key={o.id}
                        onPress={() => router.push('/(user)/(tabs)/orders')}
                        style={[styles.itemRow, idx < items.length - 1 && [styles.itemDivider, { borderBottomColor: colors.divider }]]}
                      >
                        <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                          <Ionicons name={isPay ? 'card-outline' : 'clipboard-outline'} size={20} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1, gap: spacing.none }}>
                          <Text style={[styles.itemTitle, { color: colors.textDark }]}>{o.cancellationReason?.startsWith('Hết thời hạn tìm thợ') ? 'Hết thời hạn: chưa tìm được thợ nhận đơn' : STATUS_TITLE[st] || 'Cập nhật đơn hàng'}</Text>
                          {o.cancellationReason?.startsWith('Hết thời hạn tìm thợ') && (
                            <Text style={[styles.itemSub, { color: colors.textSub }]}>{o.cancellationReason}</Text>
                          )}
                          <Text style={[styles.itemSub, { color: colors.textSub }]} numberOfLines={1}>
                            {o.service?.name || o.category?.name || 'Dịch vụ tại nhà'} · #{String(o.id).slice(-6).toUpperCase()}
                          </Text>
                          <Text style={[styles.itemTime, { color: colors.textMuted }]}>
                            {o.updatedAt ? new Date(o.updatedAt).toLocaleString('vi-VN') : ''}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  header: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { fontSize: typography.title.fontSize, fontWeight: '700', color: '#182637' },
  filterRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.control, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0' },
  chipActive: { backgroundColor: '#1677B8', borderColor: '#1677B8' },
  chipText: { fontSize: typography.caption.fontSize, fontWeight: '600', color: '#64748B' },
  chipTextActive: { color: '#FFFFFF' },
  listContent: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: typography.caption.fontSize, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' },
  card: { backgroundColor: '#FFFFFF', borderRadius: radius.control, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  itemDivider: { borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  iconBox: { width: 40, height: 40, borderRadius: radius.control, backgroundColor: '#E5F1FB', alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontSize: typography.body.fontSize, fontWeight: '600', color: '#182637' },
  itemSub: { fontSize: typography.caption.fontSize, color: '#64748B' },
  itemTime: { fontSize: typography.caption.fontSize, color: '#94A3B8', marginTop: spacing.none },
  emptyBox: { alignItems: 'center', paddingVertical: spacing.touch, gap: spacing.sm },
  emptyTitle: { fontSize: typography.body.fontSize, fontWeight: '700', color: '#182637' },
  emptyDesc: { fontSize: typography.caption.fontSize, color: '#64748B', textAlign: 'center', paddingHorizontal: spacing.section },
});
