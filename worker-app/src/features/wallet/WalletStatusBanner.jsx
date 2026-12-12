import { radius, spacing, typography } from '../../theme/tokens';
import React from 'react';
import { TouchableOpacity, View, Text } from 'react-native';
import { Wallet, ChevronRight, AlertTriangle } from 'lucide-react-native';
import { money, useWorkerUI } from '../workbench/WorkerUI';

export function WalletStatusBanner({ balance = 0, minimumBalance, canAcceptOrders, loading, onPress }) {
  const { C } = useWorkerUI();
  const hasThreshold = minimumBalance != null;
  const blocked = hasThreshold && !canAcceptOrders;

  return (
    <TouchableOpacity
      nativeID="worker-wallet-status-banner"
      accessibilityRole="button"
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        padding: spacing.lg, borderRadius: radius.card, borderWidth: 1, marginBottom: spacing.md,
        backgroundColor: blocked ? C.warningBg : C.paper,
        borderColor: blocked ? C.amber : C.line,
      }}
    >
      <View style={{
        width: 40, height: 40, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center',
        backgroundColor: blocked ? C.paper : C.mint,
      }}>
        {blocked ? <AlertTriangle size={20} color={C.amber} /> : <Wallet size={20} color={C.green} />}
      </View>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', fontVariant: ['tabular-nums'], color: C.ink }}>
          {loading && !hasThreshold
            ? 'Đang kiểm tra Ví FixGo…'
            : `Ví FixGo: ${money(balance)}`}
        </Text>
        <Text style={{ fontSize: 12, color: blocked ? C.amber : C.muted, lineHeight: typography.caption.lineHeight }}>
          {hasThreshold
            ? blocked
              ? `Cần số dư > ${money(minimumBalance)} để nhận đơn · Nạp ngay`
              : `Ngưỡng nhận đơn > ${money(minimumBalance)} · Đủ điều kiện`
            : 'Chạm để nạp hoặc rút ví thợ'}
        </Text>
      </View>
      <ChevronRight size={18} color={blocked ? C.amber : C.muted} />
    </TouchableOpacity>
  );
}
