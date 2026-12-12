import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../src/theme';
import { voucherService, toVoucherTicket } from '../../../src/services/api/voucherService';
import { Button } from '../../../src/components/ui/Button';
import { Skeleton } from '../../../src/components/feedback/Skeleton';
import { FeedbackState } from '../../../src/components/feedback/FeedbackState';
import { spacing, typography, radius } from '../../../src/theme/tokens';

export default function VouchersScreen() {
  const { colors: C } = useAppTheme();
  const router = useRouter();
  const [rows, setRows] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useFocusEffect(useCallback(() => {
    let current = true;
    setLoading(true); setError('');
    voucherService.list().then(data => { if (current) setRows(data); })
      .catch(err => { if (current) setError(err.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [revision]));
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={['top', 'bottom']}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.md }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={{ padding: spacing.md }}><Ionicons name="arrow-back" size={24} color={C.text} /></Pressable>
      <Text accessibilityRole="header" style={[typography.section, { color: C.text }]}>Ưu đãi của bạn</Text>
    </View>
    <Text style={[typography.caption, { color: C.textSecondary, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }]}>Ưu đãi do FixGo tài trợ. Chọn dịch vụ để kiểm tra điều kiện và số tiền được giảm.</Text>
    <FlatList data={rows} keyExtractor={row => row.id} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => setRevision(r => r + 1)} tintColor={C.brand} />}
      ListHeaderComponent={error ? <FeedbackState error title="Không tải được ưu đãi" description={error} actionText="Thử lại" onAction={() => setRevision(r => r + 1)} /> : null}
      ListEmptyComponent={loading ? <Skeleton height={160} /> : !error ? <FeedbackState title="Chưa có voucher khả dụng" description="Ưu đãi mới sẽ xuất hiện tại đây khi được phát hành và bạn còn lượt sử dụng." /> : null}
      renderItem={({ item, index }) => <View style={{ borderRadius: radius.card, padding: spacing.lg, gap: spacing.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Ionicons name="ticket-outline" size={22} color={C.brand} /><Text style={[typography.section, { color: C.brand }]}>{item.code}</Text></View>
        <Text style={[typography.label, { color: C.text }]}>{item.title}</Text>
        <Text style={[typography.body, { color: C.textSecondary }]}>{toVoucherTicket(item, index).subtitle}</Text>
        {!!item.description && <Text style={[typography.caption, { color: C.textSecondary }]}>{item.description}</Text>}
        <Text style={[typography.caption, { color: C.textMuted }]}>{toVoucherTicket(item, index).expiryDate} · {item.perUserLimit} lượt/khách</Text>
        <Button onPress={() => router.push({ pathname: '/(user)/services', params: { voucherCode: item.code } })}>Chọn dịch vụ để dùng mã</Button>
      </View>} />
  </SafeAreaView>;
}
