import { radius, spacing, typography } from '../../theme/tokens';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, Clock, X, XCircle } from 'lucide-react-native';
import { Card, money, useWorkerUI } from '../workbench/WorkerUI';
import { WALLET_REQUEST_TITLES, WALLET_STATUSES } from './wallet.constants';
import { WalletPendingQrBox } from './WalletPendingQrBox';

function ReceiptRow({ label, value }) {
  const { C } = useWorkerUI();
  if (!value) return null;
  return (
    <View style={s.kvRow}>
      <Text style={[s.kvLabel, { color: C.muted }]}>{label}</Text>
      <Text selectable style={[s.kvVal, { color: C.ink }]}>{value}</Text>
    </View>
  );
}

function StatusBadge({ status }) {
  const { C } = useWorkerUI();
  const tone = status === 'APPROVED'
    ? { bg: C.mint, color: C.green, Icon: CheckCircle2 }
    : status === 'PENDING' ? { bg: C.warningBg, color: C.amber, Icon: Clock }
      : { bg: C.errorBg, color: status === 'REJECTED' ? C.error : C.muted, Icon: XCircle };
  return (
    <View style={[s.pill, { backgroundColor: tone.bg }]}>
      <tone.Icon size={12} color={tone.color} />
      <Text style={[s.pillText, { color: tone.color }]}>{WALLET_STATUSES[status] || status}</Text>
    </View>
  );
}

function ResolvedReceiptView({ request, isDeposit, onCancel, cancelling }) {
  const { C } = useWorkerUI();
  const accountText = isDeposit && request.platformBankAccount
    ? `${request.platformBankAccount.bankName} · ${request.platformBankAccount.accountNumber}`
    : request.bankAccountVersion ? `${request.bankAccountVersion.bankName} · •••• ${request.bankAccountVersion.lastFour}` : null;
  return (
    <View style={s.receiptList}>
      <ReceiptRow label="Tài khoản" value={accountText} />
      <ReceiptRow label="Mã đối soát" value={request.transferCode} />
      <ReceiptRow label="Mã GD ngân hàng" value={request.bankTransferRef} />
      <ReceiptRow label="Ghi chú" value={request.reviewNote} />
      {request.status === 'PENDING' && !isDeposit && onCancel ? (
        <TouchableOpacity accessibilityRole="button" disabled={cancelling} onPress={() => onCancel(request)} style={[s.cancelBtn, { borderColor: C.line }]}>
          <XCircle size={15} color={C.error} />
          <Text style={[s.cancelText, { color: C.error }]}>{cancelling ? 'Đang hủy yêu cầu…' : 'Hủy yêu cầu rút (Hoàn ví)'}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function WalletRequestDetailCard({ request, onCancel, cancelling, onDismiss }) {
  const { C } = useWorkerUI();
  if (!request) return null;
  const isDeposit = request.kind === 'DEPOSIT';
  const isPendingDeposit = isDeposit && request.status === 'PENDING';
  const title = WALLET_REQUEST_TITLES[request.kind]?.[request.status] || 'Chi tiết yêu cầu ví';
  const borderTone = request.status === 'APPROVED' ? C.green : request.status === 'PENDING' ? C.amber : C.line;

  return (
    <Card nativeID="wallet-request-detail-card" style={{ gap: spacing.md, borderColor: borderTone }}>
      <View style={s.head}>
        <View style={s.headLeft}><StatusBadge status={request.status} /><Text style={[s.title, { color: C.ink }]}>{title}</Text></View>
        {onDismiss ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Đóng chi tiết" onPress={onDismiss} style={s.close}><X size={16} color={C.muted} /></TouchableOpacity> : null}
      </View>
      <View style={[s.amountRow, { backgroundColor: C.bg, borderColor: C.line }]}>
        <Text style={[s.amount, { color: request.status === 'APPROVED' && isDeposit ? C.green : C.ink }]}>{isDeposit && request.status === 'APPROVED' ? '+' : ''}{money(request.amount)}</Text>
        <Text style={[s.subMeta, { color: C.muted }]}>{isPendingDeposit ? 'Tự động cập nhật khi admin duyệt' : WALLET_STATUSES[request.status] || request.status}</Text>
      </View>
      {isPendingDeposit ? <WalletPendingQrBox request={request} onCancel={onCancel} cancelling={cancelling} /> : <ResolvedReceiptView request={request} isDeposit={isDeposit} onCancel={onCancel} cancelling={cancelling} />}
    </Card>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  headLeft: { flex: 1, gap: spacing.xs },
  close: { padding: spacing.xs },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill },
  pillText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  title: { fontSize: typography.body.fontSize, fontWeight: '700' },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderRadius: radius.control, borderWidth: 1 },
  amount: { fontSize: typography.section.fontSize, fontWeight: '700' },
  subMeta: { fontSize: typography.caption.fontSize, fontWeight: '600' },
  receiptList: { gap: spacing.sm },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  kvLabel: { fontSize: typography.caption.fontSize },
  kvVal: { fontSize: typography.caption.fontSize, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  cancelBtn: { minHeight: 42, borderRadius: radius.control, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.xs },
  cancelText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
});
