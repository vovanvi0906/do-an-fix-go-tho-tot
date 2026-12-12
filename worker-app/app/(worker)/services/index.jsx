import { componentSize, radius, spacing, typography } from '../../../src/theme/tokens';
import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Wrench, CloudOff, SlidersHorizontal, X, Plus } from 'lucide-react-native';
import * as WorkerUI from '../../../src/features/workbench/WorkerUI';
import { EMPTY_BY_FILTER, SERVICE_FILTERS } from '../../../src/features/my-services/constants/serviceStatus';
import { useMyServices } from '../../../src/features/my-services/hooks/useMyServices';
import { ServiceScreen } from '../../../src/features/my-services/components/ServiceScreen';
import { ServiceOverview } from '../../../src/features/my-services/components/ServiceOverview';
import { ChipBar } from '../../../src/features/my-services/components/ChipBar';
import { RegisteredServiceItem } from '../../../src/features/my-services/components/RegisteredServiceItem';

import { ServiceSearchInput } from '../../../src/features/my-services/components/ServiceSearchInput';
import { searchRegisteredServices } from '../../../src/features/my-services/utils/searchRegisteredServices';

// SVC-01/02/08/09/10: registered services with backend-derived status and allowed actions.
export default function MyServicesScreen() {
  const router = useRouter();
  const { C } = WorkerUI.useWorkerUI();
  const s = useMyServices();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [showCategories, setShowCategories] = useState(false);
  const categories = useMemo(() => [...new Map((s.data?.data || []).filter(item => item.category?.id).map(item => [item.category.id, { key: item.category.id, label: item.category.name }])).values()], [s.data]);
  const items = useMemo(() => searchRegisteredServices(s.items, query, category), [s.items, query, category]);
  const filtered = !!query.trim() || category !== 'ALL' || s.filter !== 'ALL';
  const clearFilters = () => { setQuery(''); setCategory('ALL'); s.setFilter('ALL'); };
  const canRequest = s.data?.canRequest;
  const openRegister = () => router.push('/(worker)/services/register');
  const firstLoad = s.loading && !s.data;
  return (
    <View style={{ flex: 1 }}>
      <ServiceScreen title="Dịch vụ của tôi" nativeID="my-services-screen" refreshing={s.loading && !firstLoad} onRefresh={s.reload}>
      {firstLoad ? <WorkerUI.LoadingCards /> : s.error && !s.data ? (
        <WorkerUI.Empty icon={CloudOff} title="Không thể tải dịch vụ" description={s.error} action="Thử lại" onPress={s.reload} />
      ) : (
        <>
          <View style={{ gap: spacing.xs }}><Text style={{ color: C.ink, fontSize: typography.title.fontSize, fontWeight: '700' }}>Chuyên môn của bạn</Text><Text style={{ color: C.muted, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight }}>Quản lý dịch vụ và lựa chọn công việc bạn muốn nhận.</Text></View>
          <ServiceOverview summary={s.data.summary} />
          <View style={{ backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: radius.card, padding: spacing.md, gap: spacing.md }}>
            <ServiceSearchInput value={query} onChange={setQuery} />
            <ChipBar items={SERVICE_FILTERS} value={s.filter} onChange={s.setFilter} idPrefix="my-services-filter" />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: showCategories }} onPress={() => setShowCategories(!showCategories)} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center', minHeight: componentSize.touch }}><SlidersHorizontal size={16} color={category !== 'ALL' ? C.green : C.muted} /><Text style={{ color: C.ink, fontSize: typography.caption.fontSize, fontWeight: '600' }}>{category === 'ALL' ? 'Nhóm dịch vụ' : categories.find(item => item.key === category)?.label || 'Nhóm dịch vụ'}</Text></TouchableOpacity>
              {filtered ? <TouchableOpacity accessibilityRole="button" onPress={clearFilters} style={{ minHeight: componentSize.touch, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}><X size={14} color={C.green} /><Text style={{ color: C.green, fontSize: typography.caption.fontSize }}>Xóa bộ lọc</Text></TouchableOpacity> : null}
            </View>
            {showCategories ? <ChipBar items={[{ key: 'ALL', label: 'Tất cả nhóm' }, ...categories]} value={category} onChange={setCategory} idPrefix="my-services-category" /> : null}
          </View>
          {s.data.isOnline && !s.data.summary.ACTIVE ? (
            <View nativeID="my-services-online-warning" accessibilityRole="alert" style={{ padding: spacing.md, borderRadius: radius.control, backgroundColor: C.warningBg }}>
              <Text style={{ fontSize: typography.caption.fontSize, color: C.ink }}>Bạn đang bật nhận đơn nhưng không có dịch vụ nào đang hoạt động nên sẽ không nhận được đơn mới. Kích hoạt lại một dịch vụ hoặc tắt nhận đơn ở Bàn làm việc.</Text>
            </View>
          ) : null}
          {!canRequest ? (
            <View style={{ padding: spacing.md, borderRadius: radius.control, backgroundColor: C.warningBg }}>
              <Text style={{ fontSize: typography.caption.fontSize, color: C.ink }}>Hồ sơ đối tác chưa được duyệt. Dịch vụ trong hồ sơ được xét duyệt cùng hồ sơ; bạn có thể đăng ký thêm sau khi hồ sơ được duyệt.</Text>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: C.ink, fontSize: typography.body.fontSize, fontWeight: '700' }}>Danh sách dịch vụ</Text><Text accessibilityLiveRegion="polite" style={{ color: C.muted, fontSize: typography.caption.fontSize }}>{items.length} dịch vụ</Text></View>
          {!items.length ? (
            <WorkerUI.Empty icon={Wrench} title={filtered ? "Không tìm thấy dịch vụ" : "Chưa có dịch vụ"} description={filtered ? "Thử từ khóa khác hoặc xóa bộ lọc để xem thêm dịch vụ." : EMPTY_BY_FILTER[s.filter]}
              action={filtered ? 'Xóa bộ lọc' : canRequest ? 'Đăng ký thêm dịch vụ' : undefined} onPress={filtered ? clearFilters : openRegister} />
          ) : Object.entries(
              items.reduce((acc, item) => {
                const cat = item.category?.name || 'Khác';
                if (!acc[cat]) acc[cat] = [];
                acc[cat].push(item);
                return acc;
              }, {}),
            ).map(([catName, catItems]) => (
              <View key={catName} style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.none }}>
                  <Text style={{ color: C.ink, fontSize: typography.caption.fontSize, fontWeight: '700' }}>{catName}</Text>
                  <Text style={{ color: C.muted, fontSize: typography.caption.fontSize }}>{catItems.length} dịch vụ</Text>
                </View>
                <View style={{ backgroundColor: C.paper, borderRadius: radius.control, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
                  {catItems.map((item, idx) => (
                    <View key={item.id} style={{ borderBottomWidth: idx < catItems.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
                      <RegisteredServiceItem
                        item={item}
                        busy={s.busyId === item.id}
                        onDeactivate={s.deactivate}
                        onReactivate={s.reactivate}
                        onResubmit={openRegister}
                        compact
                      />
                    </View>
                  ))}
                </View>
              </View>
            ))}
        </>
      )}
    </ServiceScreen>
      {canRequest ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Đăng ký thêm dịch vụ"
          onPress={openRegister}
          style={{
            position: 'absolute',
            right: 20,
            bottom: 24,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: C.green,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 6,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
          }}
        >
          <Plus size={26} color="#FFFFFF" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
