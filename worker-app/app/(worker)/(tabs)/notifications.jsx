import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  Briefcase,
  Wallet,
  ShieldCheck,
  ChevronRight,
  CheckCheck,
  Check,
} from 'lucide-react-native';
import {
  Page,
  Heading,
  Empty,
  LoadingCards,
  Button,
  useWorkerUI,
} from '../../../src/features/workbench/WorkerUI';
import { useNotificationInbox } from '../../../src/features/notifications/useNotificationInbox';
import { notificationDestination } from '../../../src/features/notifications/notificationService';
const FILTERS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'JOB', label: 'Công việc' },
  { key: 'ACCOUNT', label: 'Tài khoản' },
  { key: 'EARNING', label: 'Thu nhập & ví' },
];
function groupLabel(value) {
  const now = new Date(),
    day = new Date(value);
  const days = Math.round(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()) -
      new Date(day.getFullYear(), day.getMonth(), day.getDate())) /
      86400000,
  );
  return days === 0 ? 'Hôm nay' : days === 1 ? 'Hôm qua' : 'Trước đó';
}
export default function WorkerNotificationsScreen() {
  const { C, u } = useWorkerUI(),
    router = useRouter();
  const [category, setCategory] = useState('ALL'),
    [unreadOnly, setUnreadOnly] = useState(false);
  const inbox = useNotificationInbox(category, unreadOnly);
  const grouped = useMemo(() => {
    const groups = new Map();
    for (const item of inbox.data?.items || []) {
      const label = groupLabel(item.createdAt);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(item);
    }
    return [...groups];
  }, [inbox.data]);
  const open = async (item) => {
    await inbox.markRead(item);
    router.push(notificationDestination(item));
  };
  return (
    <Page
      nativeID="worker-notifications-screen"
      refreshing={inbox.loading && !!inbox.data}
      onRefresh={inbox.reload}
    >
      <Heading
        title="Thông báo"
        subtitle={
          inbox.data
            ? `${inbox.data.unreadCount} thông báo chưa đọc`
            : 'Cập nhật công việc, hồ sơ và ví của bạn'
        }
        right={
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              backgroundColor: C.mint,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bell size={24} color={C.green} />
          </View>
        }
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ gap: 8, paddingBottom: 2 }}
      >
        {FILTERS.map((item) => (
          <TouchableOpacity
            key={item.key}
            accessibilityRole="button"
            accessibilityState={{ selected: category === item.key }}
            onPress={() => {
              setCategory(item.key);
              inbox.setPage(1);
            }}
            style={{
              paddingHorizontal: 16,
              minHeight: 48,
              justifyContent: 'center',
              paddingVertical: 12,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: category === item.key ? C.green : C.line,
              backgroundColor: category === item.key ? C.green : C.paper,
            }}
          >
            <Text
              style={{
                fontSize: 14,
                fontWeight: '600',
                color: category === item.key ? C.onPrimary : C.muted,
              }}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <TouchableOpacity
          accessibilityRole="checkbox"
          accessibilityLabel="Chỉ hiện chưa đọc"
          accessibilityState={{ checked: unreadOnly }}
          onPress={() => {
            setUnreadOnly((value) => !value);
            inbox.setPage(1);
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            minHeight: 48,
          }}
        >
          <View
            style={{
              width: 18,
              height: 18,
              borderRadius: 5,
              borderWidth: 1,
              borderColor: unreadOnly ? C.green : C.line,
              backgroundColor: unreadOnly ? C.green : C.paper,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {unreadOnly && <Check size={14} color={C.onPrimary} />}
          </View>
          <Text style={{ color: C.muted, fontSize: 14 }}>Chỉ hiện chưa đọc</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={inbox.busy || !inbox.data?.unreadCount}
          onPress={inbox.readAll}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            minHeight: 48,
            opacity: inbox.busy || !inbox.data?.unreadCount ? 0.4 : 1,
          }}
        >
          <CheckCheck size={16} color={C.green} />
          <Text style={{ color: C.green, fontSize: 14, fontWeight: '600' }}>
            {inbox.busy ? 'Đang lưu…' : 'Đọc tất cả'}
          </Text>
        </TouchableOpacity>
      </View>
      {inbox.actionError ? (
        <Text
          accessibilityRole="alert"
          style={{ color: C.error, fontSize: 12 }}
        >
          {inbox.actionError}
        </Text>
      ) : null}
      {inbox.loading && !inbox.data ? (
        <LoadingCards />
      ) : inbox.error ? (
        <Empty
          title="Không thể tải thông báo"
          description={inbox.error}
          action="Thử lại"
          onPress={inbox.reload}
        />
      ) : !grouped.length ? (
        <Empty
          icon={Bell}
          title={
            unreadOnly
              ? 'Không có thông báo chưa đọc trong mục này'
              : 'Chưa có thông báo trong mục này'
          }
          description="Các cập nhật về đơn hàng, hồ sơ, FaceID, dịch vụ, ngân hàng và ví sẽ được lưu tại đây."
        />
      ) : (
        grouped.map(([label, items]) => (
          <View key={label} style={{ gap: 10 }}>
            <Text style={u.eyebrow}>{label.toUpperCase()}</Text>
            <View style={{ gap: 12 }}>
              {items.map((item) => {
                const Icon =
                  item.category === 'JOB'
                    ? Briefcase
                    : item.category === 'EARNING'
                      ? Wallet
                      : ShieldCheck;
                return (
                  <TouchableOpacity
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title}${item.readAt ? ', đã đọc' : ', chưa đọc'}`}
                    onPress={() => open(item)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 12,
                      padding: 16,
                      backgroundColor: C.paper,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: C.line,
                      borderLeftWidth: item.readAt ? 1 : 3,
                      borderLeftColor: item.readAt ? C.line : C.green,
                    }}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 13,
                        backgroundColor: item.category === 'EARNING' ? C.successBg : item.category === 'ACCOUNT' ? C.infoBg : C.mint,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={20} color={item.category === 'EARNING' ? C.success : item.category === 'ACCOUNT' ? C.info : C.green} />
                    </View>
                    <View style={{ flex: 1, gap: 6 }}>
                      <Text
                        style={{
                          color: C.ink,
                          fontSize: 14,
                          lineHeight: 20,
                          fontWeight: item.readAt ? '500' : '700',
                        }}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={{ color: C.muted, fontSize: 14, lineHeight: 21 }}
                      >
                        {item.body}
                      </Text>
                      <Text style={{ color: C.textMuted, fontSize: 12, marginTop: 4 }}>
                        {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </Text>
                    </View>
                    <View
                      style={{ alignItems: 'center', gap: 12, paddingTop: 4 }}
                    >
                      {!item.readAt && (
                        <View
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 4,
                            backgroundColor: C.green,
                          }}
                        />
                      )}
                      <ChevronRight size={16} color={C.muted} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))
      )}
      {inbox.data?.pagination?.totalPages > 1 && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <Button
            secondary
            disabled={inbox.loading || inbox.data.pagination.page <= 1}
            onPress={() => inbox.setPage(inbox.data.pagination.page - 1)}
          >
            Trước
          </Button>
          <Text style={u.body}>
            Trang {inbox.data.pagination.page}/
            {inbox.data.pagination.totalPages}
          </Text>
          <Button
            secondary
            disabled={
              inbox.loading ||
              inbox.data.pagination.page >= inbox.data.pagination.totalPages
            }
            onPress={() => inbox.setPage(inbox.data.pagination.page + 1)}
          >
            Sau
          </Button>
        </View>
      )}
    </Page>
  );
}
