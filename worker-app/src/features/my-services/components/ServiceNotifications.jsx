import { spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { CircleCheck, CircleX, ChevronRight } from 'lucide-react-native';
import { Card, Section, Button, LoadingCards, useWorkerUI } from '../../workbench/WorkerUI';
import { useServiceEvents } from '../hooks/useServiceEvents';

const title = (e) => (e.type === 'REJECTED' ? 'Dịch vụ bị từ chối' : e.viaProfile ? 'Dịch vụ được duyệt cùng hồ sơ' : 'Dịch vụ đã được duyệt');

// Section of the Notifications tab; tapping opens "Dịch vụ của tôi".
export function ServiceNotifications() {
  const { C, u } = useWorkerUI();
  const router = useRouter();
  const ev = useServiceEvents();
  return (
    <View nativeID="service-notifications" style={{ gap: spacing.md }}>
      <Section title="Thông báo dịch vụ" />
      {ev.error && !ev.data ? (
        <Card><Text style={u.body}>{ev.error}</Text><Button secondary onPress={ev.reload}>Thử lại thông báo dịch vụ</Button></Card>
      ) : !ev.data ? <LoadingCards /> : !ev.data.items.length ? (
        <Text style={u.body}>Chưa có kết quả xét duyệt dịch vụ.</Text>
      ) : (
        <Card style={{ paddingVertical: spacing.xs }}>
          {ev.data.items.map((e, i) => {
            const Icon = e.type === 'REJECTED' ? CircleX : CircleCheck;
            return (
              <TouchableOpacity key={e.eventId} nativeID={`service-event-${e.eventId}`} accessibilityRole="button" onPress={() => router.push('/(worker)/services')}
                style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center', minHeight: 64, paddingVertical: spacing.md, borderBottomWidth: i < ev.data.items.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
                <Icon size={20} color={e.type === 'REJECTED' ? C.error : C.green} />
                <View style={{ flex: 1, gap: spacing.none }}>
                  <Text style={u.rowTitle}>{title(e)}</Text>
                  <Text style={u.body} numberOfLines={2}>{e.serviceName || 'Dịch vụ'}{e.reason ? ` · Lý do: ${e.reason}` : ''}</Text>
                  <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>{new Date(e.at).toLocaleString('vi-VN')}</Text>
                </View>
                <ChevronRight size={17} color={C.muted} />
              </TouchableOpacity>
            );
          })}
        </Card>
      )}
      {ev.data?.totalPages > 1 ? (
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Button secondary disabled={ev.page <= 1} onPress={() => ev.setPage(ev.page - 1)}>Trước</Button>
          <Button secondary disabled={ev.page >= ev.data.totalPages} onPress={() => ev.setPage(ev.page + 1)}>Sau</Button>
        </View>
      ) : null}
    </View>
  );
}
