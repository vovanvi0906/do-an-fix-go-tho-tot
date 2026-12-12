import { spacing } from '../../../src/theme/tokens';
import React, { useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Inbox, CloudOff } from 'lucide-react-native';
import * as WorkerUI from '../../../src/features/workbench/WorkerUI';
import { EMPTY_BY_FILTER } from '../../../src/features/support/constants/statuses';
import { useSupportTickets } from '../../../src/features/support/hooks/useSupportTickets';
import { useSupportTheme } from '../../../src/features/support/hooks/useSupportTheme';
import { SupportScreen, InlineError } from '../../../src/features/support/components/SupportScreen';
import { StatusFilterBar } from '../../../src/features/support/components/StatusFilterBar';
import { TicketCard } from '../../../src/features/support/components/TicketCard';

// HELP-11: my tickets, server-side status filter + pagination, socket-driven refresh.
export default function MySupportTicketsScreen() {
  const router = useRouter();
  const { C } = useSupportTheme();
  const [status, setStatus] = useState('ALL');
  const list = useSupportTickets(status);
  const firstLoad = list.loading && !list.items.length;

  return (
    <SupportScreen title="Yêu cầu của tôi" nativeID="support-tickets-screen" refreshing={list.loading && !firstLoad} onRefresh={list.refresh}>
      <StatusFilterBar value={status} onChange={setStatus} />
      {firstLoad ? <WorkerUI.LoadingCards /> : list.error ? (
        <WorkerUI.Empty icon={CloudOff} title="Không thể tải yêu cầu hỗ trợ" description={list.error} action="Thử lại" onPress={list.refresh} />
      ) : !list.items.length ? (
        <WorkerUI.Empty icon={Inbox} title="Chưa có yêu cầu" description={EMPTY_BY_FILTER[status]}
          action="Gửi yêu cầu hỗ trợ" onPress={() => router.push('/(worker)/support/new')} />
      ) : (
        <View nativeID="support-ticket-list" style={{ gap: spacing.md }}>
          {list.items.map((t) => <TicketCard key={t.id} ticket={t} onPress={() => router.push(`/(worker)/support/${t.id}`)} />)}
          <InlineError message={list.moreError} onRetry={list.loadMore} />
          {list.loadingMore ? <ActivityIndicator color={C.green} /> : list.hasMore ? (
            <WorkerUI.Button secondary onPress={list.loadMore}>Tải thêm</WorkerUI.Button>
          ) : null}
        </View>
      )}
    </SupportScreen>
  );
}
