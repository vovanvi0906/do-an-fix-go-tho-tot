import { componentSize, radius, spacing, typography } from '../../theme/tokens';
import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { money, useWorkerUI } from '../workbench/WorkerUI';
import { DEPOSIT_PRESETS, WITHDRAW_PRESETS } from './wallet.constants';

function computeShortfall(data) {
  const diff = Number(data?.minimumBalance || 0) - Number(data?.balance || 0);
  return diff < 0 ? 0 : Math.max(10000, Math.ceil((diff + 10000) / 1000) * 1000);
}

export function WalletActionPresets({ data, kind, amount, pending, onChangeAmount }) {
  const { C } = useWorkerUI();
  const s = React.useMemo(() => createStyles(C), [C]);
  const presets = kind === 'DEPOSIT' ? DEPOSIT_PRESETS : WITHDRAW_PRESETS;
  const maxWithdraw = Math.floor(Number(data?.withdrawable || 0));
  const numeric = Number(amount);
  const shortfall = kind === 'DEPOSIT' && !data?.canAcceptOrders ? computeShortfall(data) : 0;
  const projected = Number(data?.balance || 0) + (kind === 'DEPOSIT' ? numeric : -numeric);

  return (
    <View style={s.wrap}>
      <View style={s.chipRow}>
        {presets.map((val) => {
          const disabled = pending || (kind === 'WITHDRAW' && val > maxWithdraw);
          return (
            <TouchableOpacity key={val} disabled={disabled} onPress={() => onChangeAmount(String(val))} style={[s.chip, amount === String(val) && s.active, disabled && { opacity: 0.45 }]}>
              <Text style={s.chipText}>{val >= 1000000 ? '1 triệu' : `${val / 1000}k`}</Text>
            </TouchableOpacity>
          );
        })}
        {shortfall > 0 ? (
          <TouchableOpacity disabled={pending} onPress={() => onChangeAmount(String(shortfall))} style={[s.chip, amount === String(shortfall) && s.active]}>
            <Text style={[s.chipText, { color: C.green }]}>Đủ ngưỡng</Text>
          </TouchableOpacity>
        ) : null}
        {kind === 'WITHDRAW' && maxWithdraw >= 10000 ? (
          <TouchableOpacity disabled={pending} onPress={() => onChangeAmount(String(maxWithdraw))} style={[s.chip, amount === String(maxWithdraw) && s.active]}>
            <Text style={[s.chipText, { color: C.green }]}>Tối đa</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={s.inputWrap}>
        <TextInput
          accessibilityLabel="Số tiền nạp hoặc rút"
          value={amount}
          onChangeText={(v) => onChangeAmount(v.replace(/[^\d]/g, ''))}
          placeholder="Nhập số tiền (tối thiểu 10.000đ)"
          placeholderTextColor={C.muted}
          keyboardType="number-pad"
          maxLength={9}
          editable={!pending}
          style={s.input}
        />
        <Text style={s.tag}>VND</Text>
      </View>
      {amount && Number.isFinite(numeric) && numeric > 0 ? (
        <View style={s.preview}>
          <Text style={s.previewLeft}>{money(numeric)}</Text>
          <Text style={[s.previewRight, { color: projected > Number(data?.minimumBalance || 0) ? C.green : C.amber }]}>
            Dự kiến sau GD: {money(Math.max(0, projected))}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
  wrap: { gap: spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.control, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg },
  active: { borderColor: C.primary, backgroundColor: C.mint },
  chipText: { fontSize: typography.caption.fontSize, fontWeight: '700', color: C.ink },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: radius.control, backgroundColor: C.bg, paddingHorizontal: spacing.md },
  input: { flex: 1, minHeight: componentSize.input, color: C.ink, fontSize: typography.body.fontSize, fontWeight: '700' },
  tag: { fontSize: typography.caption.fontSize, fontWeight: '700', color: C.muted },
  preview: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  previewLeft: { fontSize: typography.caption.fontSize, fontWeight: '700', color: C.ink },
  previewRight: { fontSize: typography.caption.fontSize, fontWeight: '700' },
});
