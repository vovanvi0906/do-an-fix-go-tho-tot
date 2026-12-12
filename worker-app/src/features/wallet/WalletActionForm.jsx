import { radius, spacing, typography } from '../../theme/tokens';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Landmark } from 'lucide-react-native';
import { Button, Card, Row, money, useWorkerUI } from '../workbench/WorkerUI';
import { WALLET_KINDS } from './wallet.constants';
import { WalletActionPresets } from './WalletActionPresets';

function KindTabs({ kind, pending, onChangeKind, C, s }) {
  return (
    <View style={s.tabs}>
      {['DEPOSIT', 'WITHDRAW'].map((value) => {
        const active = kind === value;
        const Icon = value === 'DEPOSIT' ? ArrowDownLeft : ArrowUpRight;
        return (
          <TouchableOpacity key={value} accessibilityRole="radio" accessibilityState={{ selected: active }} disabled={pending} onPress={() => onChangeKind(value)} style={[s.tab, active && s.selected]}>
            <Icon size={15} color={active ? C.green : C.muted} />
            <Text style={[s.text, active && { color: C.green }]}>{WALLET_KINDS[value]}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function BankSelectItem({ bank, active, pending, onSelect, C, s }) {
  return (
    <TouchableOpacity accessibilityRole="radio" accessibilityState={{ selected: active }} disabled={pending} onPress={() => onSelect(bank.id)} style={[s.bank, active && s.selected]}>
      <View style={[s.bankIcon, { backgroundColor: active ? C.paper : C.input }]}>
        <Landmark size={17} color={active ? C.green : C.muted} />
      </View>
      <View style={{ flex: 1, gap: spacing.none }}>
        <Text style={s.text}>{bank.bankName} · {bank.holderName}</Text>
        <Text selectable style={s.description}>{bank.accountNumber || `•••• ${bank.lastFour}`}</Text>
      </View>
      {active ? <CheckCircle2 size={18} color={C.green} /> : null}
    </TouchableOpacity>
  );
}

export function WalletActionForm({
  data, kind, banks, bankId, amount, pending,
  onChangeKind, onSelectBank, onChangeAmount, onSubmit, onManageBanks,
}) {
  const { C } = useWorkerUI();
  const s = React.useMemo(() => createStyles(C), [C]);

  return (
    <Card style={{ gap: spacing.md }}>
      <KindTabs kind={kind} pending={pending} onChangeKind={onChangeKind} C={C} s={s} />
      <Text style={s.description}>
        {kind === 'DEPOSIT'
          ? 'Chọn tài khoản nhận, nhập số tiền và quét VietQR để cộng ví nhanh.'
          : `Có thể rút tối đa ${money(data.withdrawable)} (giữ lại tối thiểu ${money(data.minimumBalance)}).`}
      </Text>
      {banks.map((bank) => <BankSelectItem key={bank.id} bank={bank} active={bankId === bank.id} pending={pending} onSelect={onSelectBank} C={C} s={s} />)}
      {kind === 'DEPOSIT' && !banks.length ? <Text style={s.warning}>FixGo chưa cấu hình tài khoản nhận tiền. Vui lòng liên hệ hỗ trợ.</Text> : null}
      {kind === 'WITHDRAW' && !banks.length ? <Row title="Thêm tài khoản ngân hàng" subtitle="Cần tài khoản đã được admin xác minh" onPress={onManageBanks} /> : null}
      {kind === 'WITHDRAW' && banks.length ? (
        <TouchableOpacity accessibilityRole="button" onPress={onManageBanks}>
          <Text style={[s.link, { color: C.green }]}>Quản lý tài khoản ngân hàng nhận tiền ›</Text>
        </TouchableOpacity>
      ) : null}
      <WalletActionPresets data={data} kind={kind} amount={amount} pending={pending} onChangeAmount={onChangeAmount} />
      <Button disabled={pending || !bankId || (kind === 'WITHDRAW' && data.withdrawable < 10000)} onPress={onSubmit}>
        {pending ? 'Đang gửi…' : kind === 'DEPOSIT' ? 'Tạo yêu cầu nạp tiền' : 'Gửi yêu cầu rút tiền'}
      </Button>
    </Card>
  );
}

const createStyles = (C) => StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.xs, padding: spacing.xs, borderRadius: radius.control, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  tab: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderWidth: 1, borderColor: 'transparent' },
  selected: { borderColor: C.primary, backgroundColor: C.mint },
  text: { color: C.ink, fontSize: typography.caption.fontSize, fontWeight: '700', flexShrink: 1 },
  description: { color: C.muted, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  warning: { color: C.amber, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  link: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  bank: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.control, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg },
  bankIcon: { width: 38, height: 38, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
});
