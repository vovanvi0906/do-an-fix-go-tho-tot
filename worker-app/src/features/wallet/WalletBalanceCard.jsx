import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AlertCircle, CheckCircle2, Lock, Sparkles, Wallet } from 'lucide-react-native';
import { useAppTheme } from '../../theme';
import { money } from '../workbench/WorkerUI';
import { summarizePending } from './walletTransition';

function HeroHeader({ eligible }) {
  return (
    <View style={s.topRow}>
      <View style={s.brandRow}>
        <View style={s.iconWrap}><Wallet color="#A7F3D0" size={16} /></View>
        <Text style={s.label}>SỐ DƯ VÍ FIXGO</Text>
      </View>
      <View style={[s.badge, { backgroundColor: eligible ? 'rgba(110,231,183,0.18)' : 'rgba(251,191,36,0.22)' }]}>
        {eligible ? <CheckCircle2 size={13} color="#A7F3D0" /> : <AlertCircle size={13} color="#FDE68A" />}
        <Text style={[s.badgeText, { color: eligible ? '#ECFDF5' : '#FEF3C7' }]}>
          {eligible ? 'Đủ điều kiện số dư để nhận đơn' : 'Chưa đủ điều kiện nhận đơn'}
        </Text>
      </View>
    </View>
  );
}

function HeroStatTile({ label, value, caption, locked }) {
  return (
    <View style={s.statTile}>
      <View style={s.statTop}>
        <Text style={s.statLabel}>{label}</Text>
        {locked ? <Lock size={11} color="#FDE68A" /> : null}
      </View>
      <Text style={s.statValue}>{value}</Text>
      {caption ? <Text style={[s.statCaption, locked && { color: '#FDE68A' }]}>{caption}</Text> : null}
    </View>
  );
}

export function WalletBalanceCard({ data, recentDelta = 0 }) {
  const { isDark } = useAppTheme();
  const eligible = Boolean(data?.canAcceptOrders);
  const minBal = Number(data?.minimumBalance || 0);
  const balance = Number(data?.balance || 0);
  const pct = minBal > 0 ? Math.min(100, Math.max(4, Math.round((balance / minBal) * 100))) : 100;
  const pending = summarizePending(data?.requests);
  const colors = isDark ? ['#0D2E26', '#12493B', '#0B6350'] : ['#0E3E34', '#087F68', '#0D9478'];

  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.card}>
      <View pointerEvents="none" style={[s.glow, s.glowTop]} />
      <View pointerEvents="none" style={[s.glow, s.glowBottom]} />
      <HeroHeader eligible={eligible} />
      <View style={s.balanceRow}>
        <Text style={s.balance}>{money(balance)}</Text>
        {recentDelta > 0 ? (
          <View style={s.deltaPill}>
            <Sparkles size={12} color="#064E3B" />
            <Text style={s.deltaText}>+{money(recentDelta)} vừa cộng</Text>
          </View>
        ) : null}
      </View>
      <View style={s.progressWrap}>
        <View style={s.track}>
          <View style={[s.fill, { width: `${pct}%`, backgroundColor: eligible ? '#6EE7B7' : '#FBBF24' }]} />
        </View>
        <Text style={s.thresholdText}>
          {eligible ? `Ngưỡng nhận đơn hiện tại: > ${money(minBal)}` : `Cần số dư trên ${money(minBal)} để nhận đơn`}
        </Text>
      </View>
      <View style={s.statsRow}>
        <HeroStatTile label="Có thể rút" value={money(data?.withdrawable)} caption={data?.hasActiveOrder ? 'Khóa rút khi đang làm đơn' : 'Sẵn sàng rút về ngân hàng'} locked={Boolean(data?.hasActiveOrder)} />
        <HeroStatTile label="Chờ đối soát" value={pending.count > 0 ? money(pending.total) : '0 đ'} caption={pending.count > 0 ? `${pending.count} yêu cầu đang chờ` : 'Đã cập nhật mới nhất'} />
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 24, padding: 20, gap: 14, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(167,243,208,0.25)' },
  glow: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(167,243,208,0.1)' },
  glowTop: { width: 160, height: 160, top: -65, right: -45 },
  glowBottom: { width: 120, height: 120, bottom: -55, left: -35, backgroundColor: 'rgba(255,255,255,0.06)' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconWrap: { width: 30, height: 30, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: '#D1FAE5' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  badgeText: { fontSize: 11.5, fontWeight: '700' },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  balance: { fontSize: 35, fontWeight: '800', letterSpacing: -0.8, color: '#FFFFFF' },
  deltaPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#6EE7B7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  deltaText: { fontSize: 11.5, fontWeight: '800', color: '#064E3B' },
  progressWrap: { gap: 6 },
  track: { height: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.16)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99 },
  thresholdText: { fontSize: 12.5, fontWeight: '600', color: '#ECFDF5' },
  statsRow: { flexDirection: 'row', gap: 10 },
  statTile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 14, padding: 11, gap: 3, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statLabel: { fontSize: 11, fontWeight: '700', color: '#A7F3D0' },
  statValue: { fontSize: 15.5, fontWeight: '800', color: '#FFFFFF' },
  statCaption: { fontSize: 10.5, color: 'rgba(236,253,245,0.8)' },
});
