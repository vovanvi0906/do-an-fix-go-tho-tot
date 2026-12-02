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
        flexDirection: 'row', alignItems: 'center', gap: 12,
        padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 14,
        backgroundColor: blocked ? C.warningBg : C.paper,
        borderColor: blocked ? C.amber : C.line,
      }}
    >
      <View style={{
        width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
        backgroundColor: blocked ? C.paper : C.mint,
      }}>
        {blocked ? <AlertTriangle size={20} color={C.amber} /> : <Wallet size={20} color={C.green} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.ink }}>
          {loading && !hasThreshold
            ? 'Đang kiểm tra Ví FixGo…'
            : `Ví FixGo: ${money(balance)}`}
        </Text>
        <Text style={{ fontSize: 12, color: blocked ? C.amber : C.muted, lineHeight: 17 }}>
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
