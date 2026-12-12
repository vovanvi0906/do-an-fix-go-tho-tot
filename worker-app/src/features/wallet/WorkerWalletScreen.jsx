import { componentSize, radius, spacing, typography } from '../../theme/tokens';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Empty, LoadingCards, Page, useWorkerUI } from '../workbench/WorkerUI';
import { useWorkerWallet } from './useWorkerWallet';
import { WalletBalanceCard } from './WalletBalanceCard';
import { WalletLiveBanner } from './WalletLiveBanner';
import { WalletActionForm } from './WalletActionForm';
import { WalletRequestDetailCard } from './WalletRequestDetailCard';
import { WalletHistorySection } from './WalletHistorySection';
import { summarizePending } from './walletTransition';

function WalletHeader({ pendingCount, onBack, C }) {
  return (
    <View style={s.header}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={[s.backBtn, { backgroundColor: C.paper, borderColor: C.line }]}>
        <ArrowLeft color={C.ink} size={20} />
      </TouchableOpacity>
      <View style={s.titleBox}>
        <Text style={[s.title, { color: C.ink }]}>Ví FixGo</Text>
        <Text style={[s.subtitle, { color: C.muted }]}>Đối soát & hạn mức nhận đơn</Text>
      </View>
      <View style={[s.livePill, { backgroundColor: pendingCount > 0 ? C.warningBg : C.mint }]}>
        <View style={[s.dot, { backgroundColor: pendingCount > 0 ? C.amber : C.green }]} />
        <Text style={[s.liveText, { color: pendingCount > 0 ? C.amber : C.green }]}>
          {pendingCount > 0 ? `${pendingCount} chờ duyệt` : 'Trực tiếp'}
        </Text>
      </View>
    </View>
  );
}

export default function WorkerWalletScreen() {
  const router = useRouter();
  const { C } = useWorkerUI();
  const wallet = useWorkerWallet();
  const { data, error, loading, load } = wallet;
  const pendingSummary = summarizePending(data?.requests);

  return (
    <Page nativeID="worker-wallet-screen" refreshing={loading} onRefresh={() => load(false)}>
      <WalletHeader pendingCount={pendingSummary.count} onBack={() => router.back()} C={C} />
      {loading && !data ? (
        <LoadingCards count={3} />
      ) : error ? (
        <Empty title="Chưa tải được ví" description={error} action="Thử lại" onPress={() => load(false)} />
      ) : data ? (
        <>
          <WalletBalanceCard data={data} recentDelta={wallet.liveNotice?.delta || 0} />
          <WalletLiveBanner notice={wallet.liveNotice} onDismiss={wallet.dismissNotice} />
          <WalletRequestDetailCard
            request={wallet.created}
            onCancel={wallet.cancelRequest}
            cancelling={Boolean(wallet.cancellingId && wallet.cancellingId === wallet.created?.id)}
            onDismiss={() => wallet.setCreated(null)}
          />
          <WalletActionForm
            data={data} kind={wallet.kind} banks={wallet.banks} bankId={wallet.bankId} amount={wallet.amount} pending={wallet.pending}
            onChangeKind={(nextKind) => {
              wallet.setKind(nextKind); wallet.setBankId('');
              if (wallet.created?.status !== 'PENDING') wallet.setCreated(null);
            }}
            onSelectBank={wallet.setBankId} onChangeAmount={wallet.setAmount} onSubmit={wallet.submit}
            onManageBanks={() => router.push('/(worker)/bank-account')}
          />
          <WalletHistorySection data={data} page={wallet.page} activeRequestId={wallet.created?.id} onChangePage={wallet.setPage} onSelectRequest={wallet.setCreated} />
        </>
      ) : null}
    </Page>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  backBtn: { width: componentSize.touch, height: componentSize.touch, borderRadius: radius.control, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  titleBox: { flex: 1, gap: spacing.none },
  title: { fontSize: typography.section.fontSize, fontWeight: '700' },
  subtitle: { fontSize: typography.caption.fontSize },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill },
  dot: { width: 7, height: 7, borderRadius: radius.pill },
  liveText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
});
