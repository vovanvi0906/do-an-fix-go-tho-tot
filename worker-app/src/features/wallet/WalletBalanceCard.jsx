import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, CheckCircle2, Lock, Wallet } from 'lucide-react-native';
import { useAppTheme } from '../../theme';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';
import { money } from '../workbench/WorkerUI';
import { summarizePending } from './walletTransition';

function HeroHeader({ eligible, C, s }) {
  const StatusIcon = eligible ? CheckCircle2 : AlertCircle;
  return <View style={s.topRow}>
    <View style={s.brandRow}><Wallet color={C.brand} size={iconSize.large} /><Text style={s.label}>Số dư ví FixGo</Text></View>
    <View style={[s.badge, { backgroundColor: eligible ? C.successBg : C.warningBg }]}>
      <StatusIcon size={iconSize.small} color={eligible ? C.success : C.warning} />
      <Text style={[s.badgeText, { color: eligible ? C.success : C.warning }]}>
        {eligible ? 'Đủ điều kiện số dư để nhận đơn' : 'Chưa đủ điều kiện nhận đơn'}
      </Text>
    </View>
  </View>;
}
function HeroStatTile({ label, value, caption, locked, C, s }) {
  return <View style={s.statTile}>
    <View style={s.statTop}><Text style={s.statLabel}>{label}</Text>{locked ? <Lock size={iconSize.small} color={C.warning} /> : null}</View>
    <Text style={s.statValue}>{value}</Text>
    {caption ? <Text style={[s.statCaption, locked && { color: C.warning }]}>{caption}</Text> : null}
  </View>;
}
export function WalletBalanceCard({ data, recentDelta = 0 }) {
  const { colors: C } = useAppTheme();
  const s = React.useMemo(() => createStyles(C), [C]);
  const eligible = Boolean(data?.canAcceptOrders);
  const minBal = Number(data?.minimumBalance || 0);
  const balance = Number(data?.balance || 0);
  const pct = minBal > 0 ? Math.min(100, Math.max(4, Math.round((balance / minBal) * 100))) : 100;
  const pending = summarizePending(data?.requests);
  return <View nativeID="worker-wallet-balance-card" style={s.card}>
    <HeroHeader eligible={eligible} C={C} s={s} />
    <View style={s.balanceRow}>
      <Text selectable style={s.balance}>{money(balance)}</Text>
      {recentDelta > 0 ? <Text accessibilityLiveRegion="polite" style={s.deltaText}>+{money(recentDelta)} vừa cộng</Text> : null}
    </View>
    <View style={s.progressWrap}>
      <View accessible={false} style={s.track}><View style={[s.fill, { width: `${pct}%`, backgroundColor: eligible ? C.success : C.warning }]} /></View>
      <Text style={s.thresholdText}>
        {eligible ? `Ngưỡng nhận đơn hiện tại: > ${money(minBal)}` : `Cần số dư trên ${money(minBal)} để nhận đơn`}
      </Text>
    </View>
    <View style={s.statsRow}>
      <HeroStatTile label="Có thể rút" value={money(data?.withdrawable)} caption={data?.hasActiveOrder ? 'Khóa rút khi đang làm đơn' : 'Sẵn sàng rút về ngân hàng'} locked={Boolean(data?.hasActiveOrder)} C={C} s={s} />
      <HeroStatTile label="Chờ đối soát" value={pending.count > 0 ? money(pending.total) : '0 đ'} caption={pending.count > 0 ? `${pending.count} yêu cầu đang chờ` : 'Đã cập nhật mới nhất'} C={C} s={s} />
    </View>
  </View>;
}
const createStyles = C => StyleSheet.create({
  card: { borderRadius: radius.card, padding: spacing.lg, gap: spacing.lg, backgroundColor: C.surface, borderWidth: componentSize.border, borderColor: C.border },
  topRow: { alignItems: 'flex-start', gap: spacing.md },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { ...typography.label, color: C.text },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.compact },
  badgeText: { ...typography.caption, flexShrink: 1 },
  balanceRow: { alignItems: 'flex-start', gap: spacing.sm },
  balance: { ...typography.display, color: C.text, fontVariant: ['tabular-nums'] },
  deltaText: { ...typography.caption, color: C.success },
  progressWrap: { gap: spacing.sm },
  track: { height: spacing.sm, borderRadius: radius.small, backgroundColor: C.disabledBg, overflow: 'hidden' },
  fill: { height: '100%' },
  thresholdText: { ...typography.caption, color: C.textSecondary },
  statsRow: { gap: spacing.lg, borderTopWidth: componentSize.border, borderColor: C.border, paddingTop: spacing.lg },
  statTile: { gap: spacing.xs },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statLabel: { ...typography.caption, color: C.textSecondary },
  statValue: { ...typography.section, color: C.text, fontVariant: ['tabular-nums'] },
  statCaption: { ...typography.caption, color: C.textSecondary },
});
