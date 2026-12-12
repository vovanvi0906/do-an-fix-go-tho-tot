import { spacing } from '../../../src/theme/tokens';
import React from 'react';
import { ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CloudOff } from 'lucide-react-native';
import * as WorkerUI from '../../../src/features/workbench/WorkerUI';
import { useSupportTicketDetail } from '../../../src/features/support/hooks/useSupportTicketDetail';
import { useSupportTheme } from '../../../src/features/support/hooks/useSupportTheme';
import { SupportScreen, SectionTitle } from '../../../src/features/support/components/SupportScreen';
import { TicketSummaryCard } from '../../../src/features/support/components/TicketSummaryCard';
import { ResolutionCard } from '../../../src/features/support/components/ResolutionCard';
import { MessageList } from '../../../src/features/support/components/MessageList';
import { ReplyInput } from '../../../src/features/support/components/ReplyInput';

// HELP-12/13: ticket detail, staff replies, add info, confirm resolution.
export default function SupportTicketDetailScreen() {
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { C } = useSupportTheme();
  const d = useSupportTicketDetail(id);
  const t = d.ticket;
  const footer = t ? (
    <ReplyInput onSend={d.replies.send} disabled={!t.canReply}
      disabledReason="Yêu cầu đã đóng. Hãy gửi yêu cầu mới nếu bạn cần hỗ trợ thêm." />
  ) : null;

  return (
    <SupportScreen title="Chi tiết yêu cầu" nativeID="support-ticket-detail-screen" footer={footer}
      refreshing={d.refreshing} onRefresh={d.reload}>
      {d.loading ? <ActivityIndicator color={C.green} style={{ marginTop: spacing.xxxl }} /> : !t ? (
        <WorkerUI.Empty icon={CloudOff} title="Không thể tải yêu cầu" description={d.error || 'Yêu cầu không tồn tại.'} action="Thử lại" onPress={d.reload} />
      ) : (
        <>
          <TicketSummaryCard ticket={t} onOpenOrder={(orderId) => router.push(`/(worker)/job/${orderId}`)} />
          <ResolutionCard ticket={t} onClose={d.close} closing={d.closing} />
          <SectionTitle>Trao đổi với FixGo</SectionTitle>
          <MessageList messages={d.messages} pending={d.replies.pending} onRetry={d.replies.retry} onDiscard={d.replies.discard} />
        </>
      )}
    </SupportScreen>
  );
}
