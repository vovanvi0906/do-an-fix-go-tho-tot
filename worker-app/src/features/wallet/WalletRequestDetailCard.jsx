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
    <Card nativeID="wallet-request-detail-card" style={{ gap: 12, borderColor: borderTone }}>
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
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  headLeft: { flex: 1, gap: 6 },
  close: { padding: 4 },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontSize: 11.5, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '800' },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 12, borderWidth: 1 },
  amount: { fontSize: 20, fontWeight: '800' },
  subMeta: { fontSize: 12, fontWeight: '600' },
  receiptList: { gap: 8 },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  kvLabel: { fontSize: 12.5 },
  kvVal: { fontSize: 12.5, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  cancelBtn: { minHeight: 42, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
  cancelText: { fontSize: 13, fontWeight: '700' },
});
