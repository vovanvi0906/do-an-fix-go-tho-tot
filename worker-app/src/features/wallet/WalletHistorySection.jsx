import { radius, spacing, typography } from '../../theme/tokens';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { Button, Card, money, useWorkerUI } from '../workbench/WorkerUI';
import { WALLET_KINDS, WALLET_STATUSES } from './wallet.constants';

function RequestRowCard({ req, active, onSelect, C, s }) {
  const isDeposit = req.kind === 'DEPOSIT';
  const statusColor = req.status === 'APPROVED' ? C.success : req.status === 'PENDING' ? C.amber : req.status === 'REJECTED' ? C.error : C.muted;
  const statusBg = req.status === 'APPROVED' ? C.successBg : req.status === 'PENDING' ? C.warningBg : C.input;
  return (
    <TouchableOpacity accessibilityRole="button" onPress={() => onSelect(req)} style={[s.itemCard, active && { borderColor: C.primary }]}>
      <View style={[s.dirIcon, { backgroundColor: isDeposit ? C.mint : C.warningBg }]}>
        {isDeposit ? <ArrowDownLeft size={17} color={C.green} /> : <ArrowUpRight size={17} color={C.amber} />}
      </View>
      <View style={s.itemBody}>
        <View style={s.rowBetween}>
          <Text style={s.text}>{WALLET_KINDS[req.kind] || req.kind} · {money(req.amount)}</Text>
          <View style={[s.statusPill, { backgroundColor: statusBg }]}>
            <Text style={[s.statusText, { color: statusColor }]}>{WALLET_STATUSES[req.status] || req.status}</Text>
          </View>
        </View>
        <Text selectable style={s.desc}>
          {isDeposit
            ? `${req.platformBankAccount?.bankName ? `${req.platformBankAccount.bankName} · ` : ''}${req.transferCode}`
            : req.bankAccountVersion ? `${req.bankAccountVersion.bankName} · •••• ${req.bankAccountVersion.lastFour}` : ''}
        </Text>
        <Text style={s.time}>{new Date(req.createdAt).toLocaleString('vi-VN')}</Text>
        {req.reviewNote ? <Text style={s.desc}>Ghi chú: {req.reviewNote}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

function LedgerRowCard({ tx, C, s }) {
  const credit = Number(tx.amount) >= 0;
  return (
    <Card style={s.itemCard}>
      <View style={[s.dirIcon, { backgroundColor: credit ? C.mint : C.warningBg }]}>
        {credit ? <ArrowDownLeft size={17} color={C.green} /> : <ArrowUpRight size={17} color={C.amber} />}
      </View>
      <View style={s.itemBody}>
        <View style={s.rowBetween}>
          <Text style={s.text}>{WALLET_KINDS[tx.type] || tx.type}</Text>
          <Text style={[s.text, { color: credit ? C.green : C.amber }]}>{credit && Number(tx.amount) > 0 ? '+' : ''}{money(tx.amount)}</Text>
        </View>
        {tx.description || tx.note ? <Text style={s.desc}>{tx.description || tx.note}</Text> : null}
        <Text style={s.time}>{new Date(tx.createdAt).toLocaleString('vi-VN')} · Số dư sau: {money(tx.balanceAfter)}</Text>
      </View>
    </Card>
  );
}

export function WalletHistorySection({ data, page, activeRequestId, onChangePage, onSelectRequest }) {
  const { C } = useWorkerUI();
  const s = React.useMemo(() => createStyles(C), [C]);
  const [tab, setTab] = useState('REQUESTS');

  return (
    <View style={s.wrap}>
      <View style={s.seg}>
        {[
          { key: 'REQUESTS', label: `Yêu cầu nạp / rút (${data.requests.length})` },
          { key: 'LEDGER', label: `Lịch sử ví (${data.transactions.length})` },
        ].map((item) => {
          const active = tab === item.key;
          return (
            <TouchableOpacity key={item.key} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setTab(item.key)} style={[s.segBtn, active && { backgroundColor: C.paper, borderColor: C.line }]}>
              <Text style={[s.segText, { color: active ? C.ink : C.muted }]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {tab === 'REQUESTS' ? (
        data.requests.length
          ? data.requests.map((req) => <RequestRowCard key={req.id} req={req} active={req.id === activeRequestId} onSelect={onSelectRequest} C={C} s={s} />)
          : <Text style={s.empty}>Chưa có yêu cầu nạp hoặc rút.</Text>
      ) : (
        <>
          {data.transactions.length
            ? data.transactions.map((tx) => <LedgerRowCard key={tx.id} tx={tx} C={C} s={s} />)
            : <Text style={s.empty}>Chưa có giao dịch ví.</Text>}
          <View style={s.rowBetween}>
            <Button secondary disabled={page <= 1} onPress={() => onChangePage(page - 1)}>Trang trước</Button>
            <Text style={s.desc}>{page}/{Math.max(1, data.pagination.totalPages)}</Text>
            <Button secondary disabled={page >= data.pagination.totalPages} onPress={() => onChangePage(page + 1)}>Trang sau</Button>
          </View>
        </>
      )}
      <Text style={s.footnote}>Khách trả tiền trực tiếp cho bạn. Phí mỗi đơn trừ từ ví này; tiền nạp và thưởng được cộng vào ví.</Text>
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
  wrap: { gap: spacing.md },
  seg: { flexDirection: 'row', gap: spacing.xs, padding: spacing.xs, borderRadius: radius.control, backgroundColor: C.input },
  segBtn: { flex: 1, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, borderRadius: radius.control, alignItems: 'center', borderWidth: 1, borderColor: 'transparent' },
  segText: { fontSize: typography.caption.fontSize, fontWeight: '700', textAlign: 'center' },
  itemCard: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.md, borderRadius: radius.card, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  dirIcon: { width: 36, height: 36, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', marginTop: spacing.none },
  itemBody: { flex: 1, gap: spacing.xs },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  text: { color: C.ink, fontSize: typography.caption.fontSize, fontWeight: '700', flexShrink: 1 },
  statusPill: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill },
  statusText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  desc: { color: C.muted, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  time: { color: C.muted, fontSize: typography.caption.fontSize },
  empty: { color: C.muted, fontSize: typography.caption.fontSize, textAlign: 'center', paddingVertical: spacing.lg },
  footnote: { color: C.muted, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, textAlign: 'center', paddingTop: spacing.xs },
});
